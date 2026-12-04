import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { BILLING_PLANS, getStripeClient } from "@/lib/stripe";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "school") {
    return NextResponse.json({ error: "Only school admins can manage billing." }, { status: 403 });
  }

  const stripe = getStripeClient();
  if (!stripe) {
    return NextResponse.json(
      { error: "Stripe is not configured yet (missing STRIPE_SECRET_KEY)." },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const planId = body?.planId === "pro" ? "pro" : "starter";
  const plan = BILLING_PLANS.find((p) => p.id === planId);
  const priceId = plan ? process.env[plan.priceIdEnvKey] : undefined;

  if (!priceId) {
    return NextResponse.json(
      { error: `Missing Stripe price ID env var (${plan?.priceIdEnvKey || "STRIPE_PRICE_ID"}).` },
      { status: 503 }
    );
  }

  const school = await prisma.school.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, username: true, stripeCustomerId: true },
  });
  if (!school) {
    return NextResponse.json({ error: "School not found." }, { status: 404 });
  }

  let customerId = school.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      name: school.name,
      metadata: { schoolId: school.id, username: school.username },
    });
    customerId = customer.id;
    await prisma.school.update({
      where: { id: school.id },
      data: { stripeCustomerId: customerId },
    });
  }

  const origin = req.nextUrl.origin;
  const checkoutSession = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${origin}/dashboard/settings?billing=success`,
    cancel_url: `${origin}/dashboard/settings?billing=cancelled`,
    metadata: { schoolId: school.id, planTier: planId },
    subscription_data: {
      metadata: { schoolId: school.id, planTier: planId },
    },
  });

  return NextResponse.json({ url: checkoutSession.url });
}
