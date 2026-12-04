import Stripe from "stripe";

let stripeClient: Stripe | null = null;

export function getStripeClient(): Stripe | null {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) return null;
  if (!stripeClient) {
    stripeClient = new Stripe(secretKey);
  }
  return stripeClient;
}

export interface BillingPlan {
  id: "starter" | "pro";
  name: string;
  priceMonthly: string;
  description: string;
  priceIdEnvKey: string;
  features: string[];
}

export const BILLING_PLANS: BillingPlan[] = [
  {
    id: "starter",
    name: "Starter School",
    priceMonthly: "$29/mo",
    description: "Essential leaderboards, WhatsApp alerts, and online tests for growing schools.",
    priceIdEnvKey: "STRIPE_PRICE_STARTER_ID",
    features: [
      "Up to 300 students",
      "Automated WhatsApp result & copy alerts",
      "Custom school sender name & templates",
    ],
  },
  {
    id: "pro",
    name: "Pro Campus",
    priceMonthly: "$79/mo",
    description: "Unlimited classes, custom branding, audit logs, and priority WhatsApp delivery.",
    priceIdEnvKey: "STRIPE_PRICE_PRO_ID",
    features: [
      "Unlimited students & teachers",
      "Custom school logo, color & tagline",
      "Full audit logs & priority support",
    ],
  },
];
