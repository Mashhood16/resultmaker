import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import prisma from "@/lib/prisma";
import { getStripeClient } from "@/lib/stripe";
import { logAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  const stripe = getStripeClient();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripe || !webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook not configured." },
      { status: 503 }
    );
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature header." }, { status: 400 });
  }

  const rawBody = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    logger.warn("Stripe webhook signature verification failed", {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const checkout = event.data.object as Stripe.Checkout.Session;
      const schoolId = checkout.metadata?.schoolId;
      const planTier = checkout.metadata?.planTier || "starter";
      const subscriptionId = typeof checkout.subscription === "string" ? checkout.subscription : null;
      const customerId = typeof checkout.customer === "string" ? checkout.customer : null;

      if (schoolId) {
        await prisma.school.update({
          where: { id: schoolId },
          data: {
            ...(customerId ? { stripeCustomerId: customerId } : {}),
            ...(subscriptionId ? { stripeSubscriptionId: subscriptionId } : {}),
            subscriptionStatus: "active",
            planTier,
          },
        });
        await logAudit({
          schoolId,
          actorName: "Stripe",
          actorRole: "system",
          action: "BILLING_UPDATE",
          entityType: "School",
          entityId: schoolId,
          summary: `Activated ${planTier} subscription via Stripe Checkout`,
          metadata: { eventType: event.type, subscriptionId },
        });
      }
    } else if (
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = typeof subscription.customer === "string" ? subscription.customer : null;
      const periodEndUnix = (subscription as unknown as { current_period_end?: number }).current_period_end;
      const currentPeriodEnd = periodEndUnix ? new Date(periodEndUnix * 1000) : null;
      const status = event.type === "customer.subscription.deleted" ? "canceled" : subscription.status;
      const planTier =
        event.type === "customer.subscription.deleted"
          ? "free"
          : subscription.metadata?.planTier || undefined;

      if (customerId) {
        const school = await prisma.school.findUnique({
          where: { stripeCustomerId: customerId },
          select: { id: true },
        });
        if (school) {
          await prisma.school.update({
            where: { id: school.id },
            data: {
              stripeSubscriptionId: subscription.id,
              subscriptionStatus: status,
              ...(planTier ? { planTier } : {}),
              ...(currentPeriodEnd ? { currentPeriodEnd } : {}),
            },
          });
          await logAudit({
            schoolId: school.id,
            actorName: "Stripe",
            actorRole: "system",
            action: "BILLING_UPDATE",
            entityType: "School",
            entityId: school.id,
            summary: `Subscription ${status}${planTier ? ` (${planTier})` : ""}`,
            metadata: { eventType: event.type, subscriptionId: subscription.id, status },
          });
        }
      }
    }
  } catch (err) {
    logger.error("Stripe webhook processing error", {
      eventType: event.type,
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ error: "Webhook handler failed." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
