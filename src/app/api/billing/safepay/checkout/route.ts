import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { BILLING_PLANS, getSafepayBaseUrl } from "@/lib/billing";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "school") {
    return NextResponse.json({ error: "Only school admins can manage billing." }, { status: 403 });
  }

  const apiKey = process.env.SAFEPAY_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Safepay is not configured yet (missing SAFEPAY_API_KEY). Use Raast / JazzCash / Easypaisa transfer below." },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const planId = body?.planId === "pro" ? "pro" : "starter";
  const plan = BILLING_PLANS.find((p) => p.id === planId)!;

  const school = await prisma.school.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true },
  });
  if (!school) {
    return NextResponse.json({ error: "School not found." }, { status: 404 });
  }

  const baseUrl = getSafepayBaseUrl();
  const initRes = await fetch(`${baseUrl}/order/v1/init`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client: apiKey,
      amount: plan.pricePkr,
      currency: "PKR",
      environment: process.env.SAFEPAY_ENV === "production" ? "production" : "sandbox",
    }),
  });

  const initData = await initRes.json().catch(() => null);
  const tracker = initData?.data?.token;
  if (!initRes.ok || !tracker) {
    return NextResponse.json(
      { error: "Failed to initialize Safepay checkout session." },
      { status: 502 }
    );
  }

  await prisma.billingPayment.create({
    data: {
      schoolId: school.id,
      planTier: plan.id,
      amountPkr: plan.pricePkr,
      method: "safepay",
      reference: tracker,
      status: "PENDING",
    },
  });

  const origin = req.nextUrl.origin;
  const checkoutBase =
    process.env.SAFEPAY_ENV === "production"
      ? "https://www.getsafepay.com/components"
      : "https://sandbox.api.getsafepay.com/components";

  const params = new URLSearchParams({
    env: process.env.SAFEPAY_ENV === "production" ? "production" : "sandbox",
    beacon: tracker,
    source: "custom",
    order_id: `${school.id}_${plan.id}`,
    redirect_url: `${origin}/dashboard/settings?billing=success`,
    cancel_url: `${origin}/dashboard/settings?billing=cancelled`,
  });

  return NextResponse.json({ url: `${checkoutBase}?${params.toString()}` });
}
