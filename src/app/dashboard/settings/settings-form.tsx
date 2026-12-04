"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { BILLING_PLANS } from "@/lib/stripe";
import { updateSchoolBrandingAction } from "./actions";
import {
  Building2,
  CreditCard,
  MessageSquareCode,
  ShieldCheck,
  Palette,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Loader2,
} from "lucide-react";

interface SchoolSettingsFormProps {
  school: {
    id: string;
    name: string;
    senderName: string | null;
    logoUrl: string | null;
    primaryColor: string | null;
    tagline: string | null;
    planTier: string | null;
    subscriptionStatus: string | null;
    stripeCustomerId: string | null;
    currentPeriodEnd: string | null;
  };
  stripeConfigured: boolean;
  billingBanner?: string | null;
}

export function SchoolSettingsForm({
  school,
  stripeConfigured,
  billingBanner,
}: SchoolSettingsFormProps) {
  const [name, setName] = useState(school.name);
  const [senderName, setSenderName] = useState(school.senderName || "");
  const [logoUrl, setLogoUrl] = useState(school.logoUrl || "");
  const [primaryColor, setPrimaryColor] = useState(school.primaryColor || "#4f46e5");
  const [tagline, setTagline] = useState(school.tagline || "");

  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [billingError, setBillingError] = useState<string | null>(null);
  const [billingLoading, setBillingLoading] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatusMessage(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await updateSchoolBrandingAction(formData);
      if (res.success) {
        setStatusMessage({ type: "success", text: res.message || "Saved." });
      } else {
        setStatusMessage({ type: "error", text: res.error || "Failed to save." });
      }
    });
  }

  async function handleCheckout(planId: "starter" | "pro") {
    setBillingError(null);
    setBillingLoading(planId);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setBillingError(data.error || "Could not start Stripe checkout.");
        return;
      }
      window.location.href = data.url;
    } catch {
      setBillingError("Network error starting Stripe checkout.");
    } finally {
      setBillingLoading(null);
    }
  }

  async function handlePortal() {
    setBillingError(null);
    setBillingLoading("portal");
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setBillingError(data.error || "Could not open billing portal.");
        return;
      }
      window.location.href = data.url;
    } catch {
      setBillingError("Network error opening billing portal.");
    } finally {
      setBillingLoading(null);
    }
  }

  return (
    <div className="space-y-8">
      {billingBanner === "success" && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-2 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          Subscription checkout completed! Your plan status will update automatically via Stripe webhook.
        </div>
      )}
      {billingBanner === "cancelled" && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-center gap-2 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          Stripe checkout was cancelled. No charges were made.
        </div>
      )}

      {/* Branding & WhatsApp Sender Settings */}
      <form onSubmit={handleSave} className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="text-lg font-semibold text-white">School Branding & WhatsApp Identity</h2>
              <p className="text-xs text-slate-400">
                Customize your school name, WhatsApp sign-off sender name, and visual identity.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">School Name</label>
            <input
              type="text"
              name="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              WhatsApp Sender Name
            </label>
            <input
              type="text"
              name="senderName"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder={name || "Defaults to School Name"}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
            />
            <p className="text-xs text-slate-500 mt-1">
              Used in WhatsApp message footers when sending as the school.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">School Tagline</label>
            <input
              type="text"
              name="tagline"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="e.g. Excellence in Every Classroom"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Brand Accent Color
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="w-11 h-10 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer"
              />
              <input
                type="text"
                name="primaryColor"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                placeholder="#4f46e5"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm font-mono focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Logo URL (HTTPS)
            </label>
            <input
              type="text"
              name="logoUrl"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://example.com/logo.png"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Live preview */}
        <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center gap-4">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-lg shrink-0 overflow-hidden"
            style={{ backgroundColor: primaryColor || "#4f46e5" }}
          >
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="School logo preview" className="w-full h-full object-cover" />
            ) : (
              (name || "S").slice(0, 1).toUpperCase()
            )}
          </div>
          <div>
            <div className="text-sm font-semibold text-white flex items-center gap-2">
              {name || "Your School"}
              <Palette className="w-3.5 h-3.5 text-slate-500" />
            </div>
            <div className="text-xs text-slate-400">
              {tagline || "Tagline preview"} • WhatsApp footer: {senderName || name || "School"}
            </div>
          </div>
        </div>

        {statusMessage && (
          <div
            className={`p-3 rounded-xl text-sm flex items-center gap-2 ${
              statusMessage.type === "success"
                ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"
                : "bg-red-500/10 border border-red-500/30 text-red-300"
            }`}
          >
            {statusMessage.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            {statusMessage.text}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold transition-colors flex items-center gap-2"
          >
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            Save School Settings
          </button>
        </div>
      </form>

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          href="/dashboard/templates"
          className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-indigo-500/40 transition-colors flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <MessageSquareCode className="w-5 h-5 text-indigo-400" />
            <div>
              <div className="text-sm font-semibold text-white">WhatsApp Message Templates</div>
              <div className="text-xs text-slate-400">Customize Urdu & English result/copy templates</div>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-slate-500" />
        </Link>

        <Link
          href="/dashboard/audit-logs"
          className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-indigo-500/40 transition-colors flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <div>
              <div className="text-sm font-semibold text-white">Audit Log</div>
              <div className="text-xs text-slate-400">Review grade edits, deletions, and WhatsApp sends</div>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-slate-500" />
        </Link>
      </div>

      {/* Stripe Billing & Subscription */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <CreditCard className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="text-lg font-semibold text-white">Subscription & Billing</h2>
              <p className="text-xs text-slate-400">
                Current plan:{" "}
                <span className="text-slate-200 font-semibold uppercase">
                  {school.planTier || "free"}
                </span>{" "}
                • Status:{" "}
                <span className="text-emerald-300 font-medium capitalize">
                  {school.subscriptionStatus || "trialing"}
                </span>
                {school.currentPeriodEnd && (
                  <> • Renews {new Date(school.currentPeriodEnd).toLocaleDateString()}</>
                )}
              </p>
            </div>
          </div>

          {school.stripeCustomerId && (
            <button
              type="button"
              onClick={handlePortal}
              disabled={billingLoading !== null}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors flex items-center gap-2"
            >
              {billingLoading === "portal" && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Manage Billing Portal
            </button>
          )}
        </div>

        {!stripeConfigured && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
            Stripe environment keys (`STRIPE_SECRET_KEY`, `STRIPE_PRICE_STARTER_ID`, `STRIPE_PRICE_PRO_ID`, `STRIPE_WEBHOOK_SECRET`) are not set yet. Add them in Vercel to enable live checkout.
          </div>
        )}

        {billingError && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
            {billingError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {BILLING_PLANS.map((plan) => {
            const isCurrent = school.planTier === plan.id && school.subscriptionStatus === "active";
            return (
              <div
                key={plan.id}
                className={`p-5 rounded-xl border ${
                  isCurrent
                    ? "bg-indigo-500/10 border-indigo-500/40"
                    : "bg-slate-950/60 border-slate-800"
                } flex flex-col justify-between gap-4`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-white">{plan.name}</h3>
                    <span className="text-sm font-bold text-indigo-300">{plan.priceMonthly}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{plan.description}</p>
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent || billingLoading !== null}
                  onClick={() => handleCheckout(plan.id)}
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  {billingLoading === plan.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {isCurrent ? "Current Plan" : `Subscribe to ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
