"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Circle, Sparkles, X, ArrowRight } from "lucide-react";

interface SetupChecklistProps {
  hasRoster: boolean;
  hasBranding: boolean;
  hasWhatsapp: boolean;
  hasScores: boolean;
  isSchoolAdmin: boolean;
}

const STORAGE_KEY = "cendro_setup_checklist_dismissed";

export function DashboardSetupChecklist({
  hasRoster,
  hasBranding,
  hasWhatsapp,
  hasScores,
  isSchoolAdmin,
}: SetupChecklistProps) {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      setDismissed(saved === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  const steps = [
    {
      id: "roster",
      title: "Add Classes & Student Roster",
      description: "Create your classes and import or add students with parent phone numbers.",
      done: hasRoster,
      href: "/dashboard/roster",
    },
    ...(isSchoolAdmin
      ? [
          {
            id: "branding",
            title: "Set School Logo & WhatsApp Sender Name",
            description: "Customize your school name, logo, accent color, and sign-off name.",
            done: hasBranding,
            href: "/dashboard/settings",
          },
        ]
      : []),
    {
      id: "whatsapp",
      title: "Connect WhatsApp Account",
      description: "Link your WhatsApp session so test results and alerts deliver automatically.",
      done: hasWhatsapp,
      href: "/dashboard/uploads",
    },
    {
      id: "scores",
      title: "Upload Your First Test Marks",
      description: "Upload an Excel sheet or enter marks manually to publish leaderboards.",
      done: hasScores,
      href: "/dashboard/uploads",
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const allDone = completedCount === steps.length;

  if (dismissed || allDone) return null;

  const pct = Math.round((completedCount / steps.length) * 100);

  return (
    <div className="mb-8 rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-5 shadow-lg">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-500/15 border border-indigo-500/30">
            <Sparkles className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground">
              First-Time Setup Checklist ({completedCount}/{steps.length} complete)
            </h2>
            <p className="text-xs text-muted-foreground">
              Finish these quick steps to get your school running smoothly.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setDismissed(true);
            try {
              localStorage.setItem(STORAGE_KEY, "1");
            } catch {}
          }}
          className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-accent"
          title="Dismiss checklist"
        >
          <X className="w-3.5 h-3.5" />
          Dismiss
        </button>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden mb-4">
        <div
          className="h-full bg-indigo-500 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {steps.map((step) => (
          <Link
            key={step.id}
            href={step.href}
            className={`p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3 ${
              step.done
                ? "bg-emerald-500/5 border-emerald-500/20 opacity-75"
                : "bg-card/70 border-border hover:border-indigo-500/50"
            }`}
          >
            <div className="flex items-start gap-2.5">
              {step.done ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              )}
              <div>
                <div className={`text-sm font-semibold ${step.done ? "line-through text-muted-foreground" : "text-foreground"}`}>
                  {step.title}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">{step.description}</div>
              </div>
            </div>
            {!step.done && <ArrowRight className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />}
          </Link>
        ))}
      </div>
    </div>
  );
}
