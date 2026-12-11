"use client";

import { useState, useTransition } from "react";
import { addLessonPlanAction, deleteLessonPlanAction } from "./actions";
import { Loader2, CheckCircle2, AlertCircle, Trash2, BookOpen } from "lucide-react";
import { EmptyState } from "@/components/empty-state";

type Plan = {
  id: string;
  title: string;
  content: string | null;
  className: string;
  subjectName: string;
  planDate: string | null;
};

export function LessonPlansClient({
  classes,
  subjects,
  plans,
}: {
  classes: { id: string; name: string }[];
  subjects: { id: string; name: string }[];
  plans: Plan[];
}) {
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [deleting, setDeleting] = useState<string | null>(null);

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    const form = e.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      const res = await addLessonPlanAction(fd);
      if (res.success) {
        setMessage({ type: "success", text: res.message || "Added." });
        form.reset();
      } else {
        setMessage({ type: "error", text: res.error || "Failed." });
      }
    });
  }

  function handleDelete(id: string) {
    setDeleting(id);
    const fd = new FormData();
    fd.set("id", id);
    startTransition(async () => {
      await deleteLessonPlanAction(fd);
      setDeleting(null);
    });
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-card/70 border border-border rounded-2xl p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input name="title" required placeholder="Title" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
          <input name="planDate" type="date" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
          <select name="classId" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm">
            <option value="">All classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select name="subjectId" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm">
            <option value="">All subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <textarea name="content" rows={4} placeholder="Lesson content / notes" className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
        {message && (
          <div className={`p-3 rounded-xl text-sm flex items-center gap-2 ${message.type === "success" ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300" : "bg-red-500/10 border border-red-500/30 text-red-300"}`}>
            {message.type === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            {message.text}
          </div>
        )}
        <div className="flex justify-end">
          <button type="submit" disabled={isPending} className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-50 text-white text-sm font-semibold flex items-center gap-2">
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            Add Lesson Plan
          </button>
        </div>
      </form>

      {plans.length === 0 ? (
        <EmptyState icon={BookOpen} title="No lesson plans yet" description="Add a lesson plan above to get started." />
      ) : (
        <div className="space-y-3">
          {plans.map((p) => (
            <div key={p.id} className="bg-card/70 border border-border rounded-2xl p-5">
              <div className="flex items-center justify-between mb-2">
                <div className="font-semibold text-foreground">{p.title}</div>
                <button onClick={() => handleDelete(p.id)} disabled={deleting === p.id} className="text-xs text-rose-400 hover:text-rose-300 disabled:opacity-50">
                  {deleting === p.id ? "..." : "Delete"}
                </button>
              </div>
              <div className="text-xs text-muted-foreground mb-2">
                {p.className} • {p.subjectName} {p.planDate ? `• ${p.planDate}` : ""}
              </div>
              {p.content && <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{p.content}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}