"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  UploadCloud,
  Trash2,
} from "lucide-react";

interface SchoolSettingsFormProps {
  school: {
    id: string;
    name: string;
    senderName: string | null;
    logoUrl: string | null;
    primaryColor: string | null;
    secondaryColor: string | null;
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
  raastInfo,
}: SchoolSettingsFormProps) {
  const router = useRouter();
  const [name, setName] = useState(school.name);
  const [senderName, setSenderName] = useState(school.senderName || "");
  const [logoUrl, setLogoUrl] = useState(school.logoUrl || "");
  const [primaryColor, setPrimaryColor] = useState(school.primaryColor || "#4f46e5");
  const [secondaryColor, setSecondaryColor] = useState(school.secondaryColor || "#0ea5e9");
  const [tagline, setTagline] = useState(school.tagline || "");

  const [selectedPlan, setSelectedPlan] = useState<PlanTierId>("starter");
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [billingMessage, setBillingMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [isPaymentPending, startPaymentTransition] = useTransition();

  async function extractDominantColor(file: File): Promise<string | null> {
    if (file.type === "image/svg+xml") return null;
    try {
      const url = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = url;
      });
      const canvas = document.createElement("canvas");
      canvas.width = 48;
      canvas.height = 48;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        return null;
      }
      ctx.drawImage(img, 0, 0, 48, 48);
      URL.revokeObjectURL(url);

      const { data } = ctx.getImageData(0, 0, 48, 48);
      const counts = new Map<string, { count: number; rSum: number; gSum: number; bSum: number }>();

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        if (a < 128) continue;
        // Skip near-white and near-black background pixels
        if (r > 230 && g > 230 && b > 230) continue;
        if (r < 20 && g < 20 && b < 20) continue;

        const key = `${r >> 4}-${g >> 4}-${b >> 4}`;
        const entry = counts.get(key) || { count: 0, rSum: 0, gSum: 0, bSum: 0 };
        entry.count += 1;
        entry.rSum += r;
        entry.gSum += g;
        entry.bSum += b;
        counts.set(key, entry);
      }

      let best: { count: number; rSum: number; gSum: number; bSum: number } | null = null;
      for (const entry of Array.from(counts.values())) {
        if (!best || entry.count > best.count) best = entry;
      }
      if (!best) return null;

      const avgR = Math.round(best.rSum / best.count);
      const avgG = Math.round(best.gSum / best.count);
      const avgB = Math.round(best.bSum / best.count);
      return `#${[avgR, avgG, avgB].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
    } catch {
      return null;
    }
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMessage(null);
    setIsUploadingLogo(true);
    try {
      const detectedColor = await extractDominantColor(file);
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload/logo", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setStatusMessage({ type: "error", text: data.error || "Logo upload failed." });
        return;
      }
      setLogoUrl(data.url);
      if (detectedColor) {
        setPrimaryColor(detectedColor);
        const saveFd = new FormData();
        saveFd.append("name", name);
        saveFd.append("senderName", senderName);
        saveFd.append("logoUrl", data.url);
        saveFd.append("primaryColor", detectedColor);
        saveFd.append("tagline", tagline);
        await updateSchoolBrandingAction(saveFd);
      }
      setStatusMessage({
        type: "success",
        text: detectedColor
          ? `Logo uploaded & brand color (${detectedColor}) matched automatically!`
          : "Logo uploaded and saved!",
      });
    } catch {
      setStatusMessage({ type: "error", text: "Network error uploading logo." });
    } finally {
      setIsUploadingLogo(false);
      e.target.value = "";
    }
  }

  function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatusMessage(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await updateSchoolBrandingAction(formData);
      if (res.success) {
        setStatusMessage({ type: "success", text: res.message || "Saved." });
        router.refresh();
      } else {
        setStatusMessage({ type: "error", text: res.error || "Failed to save." });
      }
    });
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
      {/* Branding & WhatsApp Sender Settings */}
      <form onSubmit={handleSave} className="bg-card/70 border border-border rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="text-lg font-semibold text-foreground">School Branding & WhatsApp Identity</h2>
              <p className="text-xs text-muted-foreground">
                Customize your school name, WhatsApp sign-off sender name, and visual identity.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">School Name</label>
            <input
              type="text"
              name="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              WhatsApp Sender Name
            </label>
            <input
              type="text"
              name="senderName"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder={name || "Defaults to School Name"}
              className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm focus:outline-none focus:border-indigo-500"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Used in WhatsApp message footers when sending as the school.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">School Tagline</label>
            <input
              type="text"
              name="tagline"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="e.g. Excellence in Every Classroom"
              className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Primary Brand Color
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="w-11 h-10 rounded-lg bg-background border border-border cursor-pointer"
              />
              <input
                type="text"
                name="primaryColor"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                placeholder="#4f46e5"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm font-mono focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Secondary Brand Color
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="w-11 h-10 rounded-lg bg-background border border-border cursor-pointer"
              />
              <input
                type="text"
                name="secondaryColor"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                placeholder="#0ea5e9"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm font-mono focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-foreground mb-1.5">
              School Logo (Stored on Vercel Storage)
            </label>
            <input type="hidden" name="logoUrl" value={logoUrl} />
            <div className="flex flex-wrap items-center gap-3">
              <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-background hover:bg-accent border border-border text-sm font-semibold text-foreground transition-colors">
                {isUploadingLogo ? (
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                ) : (
                  <UploadCloud className="w-4 h-4 text-indigo-400" />
                )}
                {isUploadingLogo ? "Uploading..." : logoUrl ? "Change Logo Image" : "Upload Logo Image"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                  onChange={handleLogoUpload}
                  disabled={isUploadingLogo}
                  className="hidden"
                />
              </label>

              {logoUrl && (
                <button
                  type="button"
                  onClick={() => setLogoUrl("")}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-semibold text-rose-300 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Logo
                </button>
              )}

              <span className="text-xs text-muted-foreground">
                PNG, JPG, WebP, GIF, or SVG (max 2MB)
              </span>
            </div>
          </div>
        </div>

        {/* Live preview */}
        <div className="p-4 rounded-xl bg-background/70 border border-border flex items-center gap-4">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center text-foreground font-bold text-lg shrink-0 overflow-hidden"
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
            <div className="text-sm font-semibold text-foreground flex items-center gap-2">
              {name || "Your School"}
              <Palette className="w-3.5 h-3.5 text-muted-foreground" />
            </div>
            <div className="text-xs text-muted-foreground">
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
            className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-50 text-white text-sm font-semibold transition-colors flex items-center gap-2"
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
          className="p-5 rounded-2xl bg-card/70 border border-border hover:border-indigo-500/40 transition-colors flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <MessageSquareCode className="w-5 h-5 text-indigo-400" />
            <div>
              <div className="text-sm font-semibold text-foreground">WhatsApp Message Templates</div>
              <div className="text-xs text-muted-foreground">Customize Urdu & English result/copy templates</div>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-muted-foreground" />
        </Link>

        <Link
          href="/dashboard/audit-logs"
          className="p-5 rounded-2xl bg-card/70 border border-border hover:border-indigo-500/40 transition-colors flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <div>
              <div className="text-sm font-semibold text-foreground">Audit Log</div>
              <div className="text-xs text-muted-foreground">Review grade edits, deletions, and WhatsApp sends</div>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-muted-foreground" />
        </Link>
      </div>

      {/* Pakistan Billing & Subscription (PKR) */}
      <div className="bg-card/70 border border-border rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <CreditCard className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-lg font-semibold text-foreground">Subscription & Billing (PKR)</h2>
              <p className="text-xs text-muted-foreground">
                Current plan:{" "}
                <span className="text-foreground font-semibold uppercase">
                  {school.planTier || "free"}
                </span>{" "}
                • Status:{" "}
                <span className="text-emerald-300 font-medium capitalize">
                  {school.subscriptionStatus || "trialing"}
                </span>
                {school.billingProvider && <> • via {school.billingProvider.toUpperCase()}</>}
                {school.currentPeriodEnd && (
                  <> • Valid until {new Date(school.currentPeriodEnd).toLocaleDateString('en-GB')}</>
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
                    : "bg-background/60 border-border"
                } flex flex-col justify-between gap-4`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-foreground">{plan.name}</h3>
                    <span className="text-sm font-bold text-emerald-300">{plan.priceLabel}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{plan.description}</p>
                  <ul className="mt-3 space-y-1.5 text-xs text-foreground">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPlan(plan.id)}
                    className={`w-full py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      isSelected
                        ? "bg-indigo-600/20 border-indigo-500 text-indigo-300"
                        : "bg-card border-border text-foreground hover:border-border"
                    }`}
                  >
                    {isCurrent ? "Current Plan (Renew)" : isSelected ? "Selected for Payment" : "Select Plan"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Raast / JazzCash / Easypaisa / Bank Transfer Submission */}
        <form onSubmit={handleManualPayment} className="p-5 rounded-xl bg-background/70 border border-border space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Landmark className="w-4 h-4 text-emerald-400" />
            Pay via Raast, Bank Transfer, JazzCash, or Easypaisa
          </div>

          {(raastInfo.iban || raastInfo.jazzcash || raastInfo.easypaisa) && (
            <div className="p-3.5 rounded-xl bg-card border border-border text-xs text-foreground space-y-1">
              {raastInfo.accountTitle && <div><span className="text-muted-foreground">Account Title:</span> {raastInfo.accountTitle}</div>}
              {raastInfo.iban && <div><span className="text-muted-foreground">Raast / IBAN:</span> <span className="font-mono">{raastInfo.iban}</span></div>}
              {raastInfo.jazzcash && <div><span className="text-muted-foreground">JazzCash:</span> <span className="font-mono">{raastInfo.jazzcash}</span></div>}
              {raastInfo.easypaisa && <div><span className="text-muted-foreground">Easypaisa:</span> <span className="font-mono">{raastInfo.easypaisa}</span></div>}
            </div>
          )}

          <input type="hidden" name="planTier" value={selectedPlan} />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">Payment Method</label>
              <select
                name="method"
                defaultValue="raast"
                className="w-full px-3 py-2 rounded-xl bg-card border border-border text-foreground text-sm focus:outline-none focus:border-indigo-500"
              >
                {PK_PAYMENT_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                TID / Reference Number
              </label>
              <input
                type="text"
                name="reference"
                required
                placeholder="e.g. RAAST-928371"
                className="w-full px-3 py-2 rounded-xl bg-card border border-border text-foreground text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Sender Account / Note (Optional)
              </label>
              <input
                type="text"
                name="proofNote"
                placeholder="e.g. Sent from HBL 0300..."
                className="w-full px-3 py-2 rounded-xl bg-card border border-border text-foreground text-sm focus:outline-none focus:border-indigo-500"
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

          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs text-muted-foreground">
              Submitting for <strong className="text-foreground">{BILLING_PLANS.find((p) => p.id === selectedPlan)?.name}</strong> ({BILLING_PLANS.find((p) => p.id === selectedPlan)?.priceLabel})
            </span>
            <button
              type="submit"
              disabled={isPaymentPending}
              className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-50 text-white text-xs font-semibold transition-colors flex items-center gap-2"
            >
              {isPaymentPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Submit Payment Reference
            </button>
          </div>
        </form>

        {recentPayments.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Recent Payment Requests
            </h3>
            <div className="divide-y divide-border rounded-xl border border-border bg-background/50">
              {recentPayments.map((p) => (
                <div key={p.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-foreground uppercase">{p.planTier}</span>{" "}
                    <span className="text-muted-foreground">
                      • PKR {p.amountPkr.toLocaleString()} via {p.method.toUpperCase()}
                    </span>{" "}
                    {p.reference && <span className="font-mono text-muted-foreground">({p.reference})</span>}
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
