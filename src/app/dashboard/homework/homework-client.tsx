"use client";

import { useState, useTransition } from "react";
import { addHomeworkAction, deleteHomeworkAction, getHomeworkTracking, setHomeworkSubmission, sendHomeworkReminder } from "./actions";
import { Loader2, CheckCircle2, AlertCircle, Trash2, ClipboardList, Users, Bell, Check } from "lucide-react";
import { EmptyState } from "@/components/empty-state";

type Item = { id: string; title: string; description: string | null; className: string; subjectName: string; dueDate: string | null };

type TrackStudent = { id: string; name: string; rollNumber: string | null; status: string; submittedAt: string | null };

export function HomeworkClient({
  classes,
  subjects,
  items,
}: {
  classes: { id: string; name: string }[];
  subjects: { id: string; name: string }[];
  items: Item[];
}) {
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [deleting, setDeleting] = useState<string | null>(null);
  const [trackingId, setTrackingId] = useState<string | null>(null);
  const [trackStudents, setTrackStudents] = useState<TrackStudent[]>([]);
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackMsg, setTrackMsg] = useState<string | null>(null);
  const [reminderPending, setReminderPending] = useState(false);

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    const form = e.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      const res = await addHomeworkAction(fd);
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
      const res = await deleteHomeworkAction(fd);
      setDeleting(null);
      if (res && !res.success) setMessage({ type: "error", text: res.error || "Failed." });
    });
  }

  async function openTracking(id: string) {
    if (trackingId === id) { setTrackingId(null); return; }
    setTrackingId(id);
    setTrackLoading(true);
    setTrackMsg(null);
    try {
      const data = await getHomeworkTracking(id);
      setTrackStudents(data.students);
    } catch (e: any) {
      setTrackMsg(e.message || "Failed to load.");
    } finally {
      setTrackLoading(false);
    }
  }

  async function toggleStatus(studentId: string, current: string) {
    if (!trackingId) return;
    const next = current === "SUBMITTED" ? "PENDING" : "SUBMITTED";
    await setHomeworkSubmission(trackingId, studentId, next);
    setTrackStudents((prev) => prev.map((s) => s.id === studentId ? { ...s, status: next, submittedAt: next === "SUBMITTED" ? new Date().toISOString().slice(0, 10) : null } : s));
  }

  async function handleReminder(id: string) {
    setReminderPending(true);
    setTrackMsg(null);
    try {
      const res = await sendHomeworkReminder(id);
      setTrackMsg(res.message || "Done.");
    } catch (e: any) {
      setTrackMsg(e.message || "Failed.");
    } finally {
      setReminderPending(false);
    }
  }

  const isOverdue = (due: string | null) => {
    if (!due) return false;
    return new Date(due) < new Date(new Date().toISOString().slice(0, 10));
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-card/70 border border-border rounded-2xl p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input name="title" required placeholder="Title" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
          <input name="dueDate" type="date" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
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
        <textarea name="description" rows={3} placeholder="Homework description" className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
        {message && (
          <div className={`p-3 rounded-xl text-sm flex items-center gap-2 ${message.type === "success" ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300" : "bg-red-500/10 border border-red-500/30 text-red-300"}`}>
            {message.type === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            {message.text}
          </div>
        )}
        <div className="flex justify-end">
          <button type="submit" disabled={isPending} className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-50 text-white text-sm font-semibold flex items-center gap-2">
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            Add Homework
          </button>
        </div>
      </form>

      {items.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No homework assigned yet" description="Add homework above to get started." />
      ) : (
        <div className="space-y-3">
          {items.map((i) => {
            const overdue = isOverdue(i.dueDate);
            return (
              <div key={i.id} className="bg-card/70 border border-border rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="font-semibold text-foreground flex items-center gap-2">
                    {i.title}
                    {overdue && <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">Overdue</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => openTracking(i.id)} className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> Track
                    </button>
                    <button onClick={() => handleDelete(i.id)} disabled={deleting === i.id} className="text-xs text-rose-400 hover:text-rose-300 disabled:opacity-50">
                      {deleting === i.id ? "..." : "Delete"}
                    </button>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground mb-2">
                  {i.className} • {i.subjectName} {i.dueDate ? `• Due: ${i.dueDate}` : ""}
                </div>
                {i.description && <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{i.description}</p>}

                {trackingId === i.id && (
                  <div className="border-t border-border pt-3 space-y-2">
                    {trackLoading ? (
                      <div className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading students...</div>
                    ) : trackMsg ? (
                      <div className="text-sm text-muted-foreground">{trackMsg}</div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-foreground">Submissions ({trackStudents.filter((s) => s.status === "SUBMITTED").length}/{trackStudents.length})</span>
                          <button onClick={() => handleReminder(i.id)} disabled={reminderPending} className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 disabled:opacity-50">
                            {reminderPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bell className="w-3.5 h-3.5" />} Remind pending
                          </button>
                        </div>
                        {trackStudents.length === 0 ? (
                          <p className="text-xs text-muted-foreground">No students in this class.</p>
                        ) : (
                          <div className="divide-y divide-border max-h-64 overflow-y-auto">
                            {trackStudents.map((st) => (
                              <div key={st.id} className="flex items-center justify-between py-2 text-sm">
                                <span className="text-foreground">
                                  {st.name} {st.rollNumber ? <span className="text-xs text-muted-foreground">#{st.rollNumber}</span> : null}
                                </span>
                                <button
                                  onClick={() => toggleStatus(st.id, st.status)}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${st.status === "SUBMITTED" ? "bg-emerald-500/15 text-emerald-300" : "bg-muted text-muted-foreground hover:bg-accent"}`}
                                >
                                  {st.status === "SUBMITTED" && <Check className="w-3.5 h-3.5" />}
                                  {st.status === "SUBMITTED" ? "Submitted" : "Pending"}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
