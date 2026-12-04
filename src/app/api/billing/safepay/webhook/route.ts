import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import prisma from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  const webhookSecret = process.env.SAFEPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json({ error: "Safepay webhook not configured." }, { status: 503 });
  }

  const signature = req.headers.get("x-sfpy-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing Safepay signature header." }, { status: 400 });
  }

  const rawBody = await req.text();
  const expectedSig = crypto
    .createHmac("sha512", webhookSecret)
    .update(rawBody)
    .digest("hex");

  if (signature !== expectedSig) {
    logger.warn("Safepay webhook signature mismatch");
    return NextResponse.json({ error: "Invalid Safepay signature." }, { status: 400 });
  }

  try {
    const payload = JSON.parse(rawBody);
    const tracker: string | undefined = payload?.data?.tracker;
    const state: string | undefined = payload?.data?.state;

    if (tracker && state === "PAID") {
      const payment = await prisma.billingPayment.findFirst({
        where: { reference: tracker },
        orderBy: { createdAt: "desc" },
      });

      if (payment && payment.status !== "PAID") {
        const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await prisma.$transaction([
          prisma.billingPayment.update({
            where: { id: payment.id },
            data: { status: "PAID" },
          }),
          prisma.school.update({
            where: { id: payment.schoolId },
            data: {
              billingProvider: "safepay",
              paymentReference: tracker,
              planTier: payment.planTier,
              subscriptionStatus: "active",
              currentPeriodEnd: nextMonth,
            },
          }),
        ]);

        await logAudit({
          schoolId: payment.schoolId,
          actorName: "Safepay",
          actorRole: "system",
          action: "BILLING_UPDATE",
          entityType: "BillingPayment",
          entityId: payment.id,
          summary: `Activated ${payment.planTier} plan (PKR ${payment.amountPkr}) via Safepay`,
          metadata: { tracker, planTier: payment.planTier },
        });
      }
    }
  } catch (err) {
    logger.error("Safepay webhook processing error", {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ error: "Webhook failed." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
