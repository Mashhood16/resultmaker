export type PlanTierId = "starter" | "pro";

export interface BillingPlan {
  id: PlanTierId;
  name: string;
  pricePkr: number;
  priceLabel: string;
  description: string;
  features: string[];
}

export const BILLING_PLANS: BillingPlan[] = [
  {
    id: "starter",
    name: "Starter School",
    pricePkr: 4900,
    priceLabel: "PKR 4,900/mo",
    description: "Essential leaderboards, WhatsApp alerts, and online tests for growing schools.",
    features: [
      "Up to 300 students",
      "Automated WhatsApp result & copy alerts",
      "Custom school sender name & Urdu/English templates",
    ],
  },
  {
    id: "pro",
    name: "Pro Campus",
    pricePkr: 12900,
    priceLabel: "PKR 12,900/mo",
    description: "Unlimited classes, custom branding, audit logs, and priority WhatsApp delivery.",
    features: [
      "Unlimited students & teachers",
      "Custom school logo, color & tagline",
      "Full audit logs & priority support",
    ],
  },
];

export const PK_PAYMENT_METHODS = [
  { id: "raast", label: "Raast (Instant Bank Transfer)" },
  { id: "jazzcash", label: "JazzCash Mobile Account" },
  { id: "easypaisa", label: "Easypaisa Mobile Account" },
  { id: "bank_transfer", label: "Bank Transfer (IBFT)" },
] as const;

export function getSafepayBaseUrl(): string {
  return process.env.SAFEPAY_ENV === "production"
    ? "https://api.getsafepay.com"
    : "https://sandbox.api.getsafepay.com";
}

export function isSafepayConfigured(): boolean {
  return Boolean(process.env.SAFEPAY_API_KEY);
}
