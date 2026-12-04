import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { getStripeClient } from "@/lib/stripe";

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

  const school = await prisma.school.findUnique({
    where: { id: session.user.id },
    select: { stripeCustomerId: true },
  });

  if (!school?.stripeCustomerId) {
    return NextResponse.json(
      { error: "No active Stripe customer found for this school yet." },
      { status: 400 }
    );
  }

  const portalSession = await stripe.billingPortal.sessions.create({
    customer: school.stripeCustomerId,
    return_url: `${req.nextUrl.origin}/dashboard/settings`,
  });

  return NextResponse.json({ url: portalSession.url });
}
