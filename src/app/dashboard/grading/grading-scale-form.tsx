"use client";

import { useState, useTransition } from "react";
import { updateGradingScaleAction } from "./actions";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";

export function GradingScaleForm({ initial, defaultScale }: { initial: string; defaultScale: string }) {
  const [value, setValue] = useState(initial || defaultScale);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  let parsedBands: { min: number; grade: string }[] = [];
  try {
    const arr = JSON.parse(value);
    if (Array.isArray(arr)) {
      parsedBands = arr
        .filter((b: any) => typeof b?.min === "number" && typeof b?.grade === "string")
        .sort((a: any, b: any) => b.min - a.min);
    }
  } catch {
    parsedBands = [];
  }

  function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await updateGradingScaleAction(fd);
      if (res.success) setMessage({ type: "success", text: res.message || "Saved." });
      else setMessage({ type: "error", text: res.error || "Failed." });
    });
  }

  return (
    <form onSubmit={handleSave} className="bg-card/70 border border-border rounded-2xl p-6 space-y-4">
      <input type="hidden" name="gradingScale" value={value} />
      <label className="block text-sm font-medium text-foreground mb-1.5">Grading scale (JSON)</label>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={12}
        className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm font-mono focus:outline-none focus:border-indigo-500"
      />
      <p className="text-xs text-muted-foreground">
        Example: <code>[{`{"min":90,"grade":"A+"}`}]</code>. Grades below the lowest band&apos;s min get &quot;F&quot;.
      </p>

      {parsedBands.length > 0 && (
        <div className="bg-background/60 border border-border rounded-xl p-4">
          <div className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Live Preview</div>
          <div className="flex flex-wrap gap-2">
            {parsedBands.map((b, i) => (
              <span key={i} className="px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-sm font-semibold border border-primary/20">
                {b.grade} <span className="text-xs opacity-70">≥ {b.min}%</span>
              </span>
            ))}
          </div>
        </div>
      )}
      {message && (
        <div
          className={`p-3 rounded-xl text-sm flex items-center gap-2 ${
            message.type === "success"
              ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"
              : "bg-red-500/10 border border-red-500/30 text-red-300"
          }`}
        >
          {message.type === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          {message.text}
        </div>
      )}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-50 text-white text-sm font-semibold transition-colors flex items-center gap-2"
        >
          {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          Save Grading Scale
        </button>
      </div>
    </form>
  );
}