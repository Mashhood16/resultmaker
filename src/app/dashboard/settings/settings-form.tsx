"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { BILLING_PLANS, PK_PAYMENT_METHODS, PlanTierId } from "@/lib/billing";
import { submitManualPaymentAction, updateSchoolBrandingAction } from "./actions";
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
  Landmark,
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
    billingProvider: string | null;
    currentPeriodEnd: string | null;
  };
  recentPayments: Array<{
    id: string;
    planTier: string;
    amountPkr: number;
    method: string;
    reference: string | null;
    status: string;
    createdAt: string;
  }>;
  safepayConfigured: boolean;
  billingBanner?: string | null;
  raastInfo: {
    iban: string;
    accountTitle: string;
    jazzcash: string;
    easypaisa: string;
  };
}

export function SchoolSettingsForm({
  school,
  recentPayments,
  safepayConfigured,
  billingBanner,
  raastInfo,
}: SchoolSettingsFormProps) {
  const [name, setName] = useState(school.name);
  const [senderName, setSenderName] = useState(school.senderName || "");
  const [logoUrl, setLogoUrl] = useState(school.logoUrl || "");
  const [primaryColor, setPrimaryColor] = useState(school.primaryColor || "#4f46e5");
  const [tagline, setTagline] = useState(school.tagline || "");

  const [selectedPlan, setSelectedPlan] = useState<PlanTierId>("starter");
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [billingMessage, setBillingMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [safepayLoading, setSafepayLoading] = useState<PlanTierId | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isPaymentPending, startPaymentTransition] = useTransition();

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

  async function handleSafepayCheckout(planId: PlanTierId) {
    setBillingMessage(null);
    setSafepayLoading(planId);
    try {
      const res = await fetch("/api/billing/safepay/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setBillingMessage({ type: "error", text: data.error || "Could not start Safepay checkout." });
        return;
      }
      window.location.href = data.url;
    } catch {
      setBillingMessage({ type: "error", text: "Network error starting Safepay checkout." });
    } finally {
      setSafepayLoading(null);
    }
  }

  function handleManualPayment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBillingMessage(null);
    const form = e.currentTarget;
    const formData = new FormData(form);
    startPaymentTransition(async () => {
      const res = await submitManualPaymentAction(formData);
      if (res.success) {
        setBillingMessage({ type: "success", text: res.message || "Payment submitted." });
        form.reset();
      } else {
        setBillingMessage({ type: "error", text: res.error || "Failed to submit payment." });
      }
    });
  }

  return (
    <div className="space-y-8">
      {billingBanner === "success" && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-2 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          Safepay checkout completed! Your plan status updates automatically once confirmed.
        </div>
      )}
      {billingBanner === "cancelled" && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-center gap-2 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          Checkout was cancelled. No charges were made.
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

      {/* Pakistan Billing & Subscription (PKR) */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <CreditCard className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-lg font-semibold text-white">Subscription & Billing (PKR)</h2>
              <p className="text-xs text-slate-400">
                Current plan:{" "}
                <span className="text-slate-200 font-semibold uppercase">
                  {school.planTier || "free"}
                </span>{" "}
                • Status:{" "}
                <span className="text-emerald-300 font-medium capitalize">
                  {school.subscriptionStatus || "trialing"}
                </span>
                {school.billingProvider && <> • via {school.billingProvider.toUpperCase()}</>}
                {school.currentPeriodEnd && (
                  <> • Valid until {new Date(school.currentPeriodEnd).toLocaleDateString()}</>
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {BILLING_PLANS.map((plan) => {
            const isCurrent = school.planTier === plan.id && school.subscriptionStatus === "active";
            const isSelected = selectedPlan === plan.id;
            return (
              <div
                key={plan.id}
                className={`p-5 rounded-xl border ${
                  isCurrent
                    ? "bg-emerald-500/10 border-emerald-500/40"
                    : isSelected
                    ? "bg-indigo-500/10 border-indigo-500/40"
                    : "bg-slate-950/60 border-slate-800"
                } flex flex-col justify-between gap-4`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-white">{plan.name}</h3>
                    <span className="text-sm font-bold text-emerald-300">{plan.priceLabel}</span>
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

                <div className="flex flex-col gap-2">
                  {safepayConfigured && (
                    <button
                      type="button"
                      disabled={isCurrent || safepayLoading !== null}
                      onClick={() => handleSafepayCheckout(plan.id)}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2"
                    >
                      {safepayLoading === plan.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      {isCurrent ? "Current Plan" : `Pay Online with Safepay (${plan.priceLabel})`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedPlan(plan.id)}
                    className={`w-full py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      isSelected
                        ? "bg-indigo-600/20 border-indigo-500 text-indigo-300"
                        : "bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-600"
                    }`}
                  >
                    {isSelected ? "Selected for Raast / Wallet Transfer" : "Pay via Raast / JazzCash / Easypaisa"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Raast / JazzCash / Easypaisa / Bank Transfer Submission */}
        <form onSubmit={handleManualPayment} className="p-5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Landmark className="w-4 h-4 text-emerald-400" />
            Pay via Raast, Bank Transfer, JazzCash, or Easypaisa
          </div>

          {(raastInfo.iban || raastInfo.jazzcash || raastInfo.easypaisa) && (
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 space-y-1">
              {raastInfo.accountTitle && <div><span className="text-slate-400">Account Title:</span> {raastInfo.accountTitle}</div>}
              {raastInfo.iban && <div><span className="text-slate-400">Raast / IBAN:</span> <span className="font-mono">{raastInfo.iban}</span></div>}
              {raastInfo.jazzcash && <div><span className="text-slate-400">JazzCash:</span> <span className="font-mono">{raastInfo.jazzcash}</span></div>}
              {raastInfo.easypaisa && <div><span className="text-slate-400">Easypaisa:</span> <span className="font-mono">{raastInfo.easypaisa}</span></div>}
            </div>
          )}

          <input type="hidden" name="planTier" value={selectedPlan} />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Payment Method</label>
              <select
                name="method"
                defaultValue="raast"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
              >
                {PK_PAYMENT_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                TID / Reference Number
              </label>
              <input
                type="text"
                name="reference"
                required
                placeholder="e.g. RAAST-928371"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Sender Account / Note (Optional)
              </label>
              <input
                type="text"
                name="proofNote"
                placeholder="e.g. Sent from HBL 0300..."
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {billingMessage && (
            <div
              className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                billingMessage.type === "success"
                  ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"
                  : "bg-red-500/10 border border-red-500/30 text-red-300"
              }`}
            >
              {billingMessage.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              {billingMessage.text}
            </div>
          )}

          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-slate-400">
              Submitting for <strong className="text-slate-200">{BILLING_PLANS.find((p) => p.id === selectedPlan)?.name}</strong> ({BILLING_PLANS.find((p) => p.id === selectedPlan)?.priceLabel})
            </span>
            <button
              type="submit"
              disabled={isPaymentPending}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors flex items-center gap-2"
            >
              {isPaymentPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Submit Payment Reference
            </button>
          </div>
        </form>

        {recentPayments.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Recent Payment Requests
            </h3>
            <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/50">
              {recentPayments.map((p) => (
                <div key={p.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-white uppercase">{p.planTier}</span>{" "}
                    <span className="text-slate-400">
                      • PKR {p.amountPkr.toLocaleString()} via {p.method.toUpperCase()}
                    </span>{" "}
                    {p.reference && <span className="font-mono text-slate-500">({p.reference})</span>}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      p.status === "APPROVED" || p.status === "PAID"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : p.status === "REJECTED"
                        ? "bg-red-500/15 text-red-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
