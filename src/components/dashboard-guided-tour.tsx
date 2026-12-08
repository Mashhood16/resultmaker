"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Compass,
  BellRing,
  CheckSquare,
  PanelLeft,
  LayoutGrid,
  FileBarChart2,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const TOUR_STORAGE_KEY = "cendro_guided_tour_v1_done";

const TOUR_STEPS = [
  {
    icon: BellRing,
    title: "1. Unsent WhatsApp Alert (Top of Overview)",
    body: "Right at the top of your dashboard, you immediately see how many WhatsApp messages are Pending or Failed — so no parent update is ever missed.",
    tip: "Click 'Open Queue' on the banner to retry or trigger Email/SMS fallback.",
  },
  {
    icon: CheckSquare,
    title: "2. First-Time Setup Checklist",
    body: "New schools see a 4-step checklist on Overview: Roster → School Branding → WhatsApp Connection → First Test Upload. It disappears automatically once completed.",
    tip: "Need to tweak branding later? Open School Settings from the top bar.",
  },
  {
    icon: PanelLeft,
    title: "3. Clean Daily Sidebar",
    body: "Your left sidebar now holds only the tools teachers use every day: Overview, Student Roster, Attendance (QR), Manage Data, and Result Wizard.",
    tip: "Use Attendance (QR) to print student QR badges or scan check-ins with any phone.",
  },
  {
    icon: LayoutGrid,
    title: "4. Top Bar Icons & More Tools Dropdown",
    body: "Secondary tools — Study Materials, Message Templates, Manage Users, School Settings, Audit Log, and My Profile — live neatly in the Top Bar dropdown.",
    tip: "You can also relaunch this Guided Tour anytime using the '?' button in the top bar.",
  },
  {
    icon: FileBarChart2,
    title: "5. Print-Friendly PDFs & Parent Portal",
    body: "On any leaderboard, click Export Report for a school-branded Print-Friendly PDF or 1-click Roman Urdu WhatsApp summaries. Parents only see delivered messages on /parent.",
    tip: "Share your /parent link with parents so they can check marks anytime with Phone + Roll #.",
  },
];

export function DashboardGuidedTour() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const handleOpen = () => {
      setStepIndex(0);
      setOpen(true);
    };
    window.addEventListener("open-guided-tour", handleOpen);

    // Auto-show only on the Overview page, and only once
    if (pathname === "/dashboard") {
      try {
        const done = localStorage.getItem(TOUR_STORAGE_KEY);
        if (!done) setOpen(true);
      } catch {}
    } else {
      setOpen(false);
    }

    return () => window.removeEventListener("open-guided-tour", handleOpen);
  }, [pathname]);

  function closeTour() {
    setOpen(false);
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, "1");
    } catch {}
  }

  if (!open) return null;

  const step = TOUR_STEPS[stepIndex];
  const Icon = step.icon;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={closeTour}>
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card text-foreground shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
        <div className="h-1.5 w-full bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500" />

        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30">
                <Icon className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  Quick Guided Tour • Step {stepIndex + 1} of {TOUR_STEPS.length}
                </div>
                <h3 className="text-lg font-bold text-foreground mt-0.5">{step.title}</h3>
              </div>
            </div>

            <button
              type="button"
              onClick={closeTour}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent"
              aria-label="Close tour"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed">{step.body}</p>

          <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-300">
            <strong>Tip:</strong> {step.tip}
          </div>

          {/* Step dots */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-1.5">
              {TOUR_STEPS.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setStepIndex(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === stepIndex ? "w-6 bg-indigo-500" : "w-2 bg-muted hover:bg-muted-foreground/40"
                  }`}
                  aria-label={`Go to step ${idx + 1}`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              {stepIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setStepIndex((i) => i - 1)}
                  className="px-3 py-1.5 rounded-xl border border-border text-xs font-semibold hover:bg-accent inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Back
                </button>
              )}
              {isLast ? (
                <button
                  type="button"
                  onClick={closeTour}
                  className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  Finish Tour
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStepIndex((i) => i + 1)}
                  className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
