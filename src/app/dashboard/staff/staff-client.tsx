"use client";

import { useState, useTransition } from "react";
import { addStaffAction, deleteStaffAction } from "./actions";
import { Loader2, CheckCircle2, AlertCircle, Trash2 } from "lucide-react";

export function AddStaffForm() {
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    const form = e.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      const res = await addStaffAction(fd);
      if (res.success) {
        setMessage({ type: "success", text: res.message || "Added." });
        form.reset();
      } else {
        setMessage({ type: "error", text: res.error || "Failed." });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="bg-card/70 border border-border rounded-2xl p-6 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <input name="name" required placeholder="Name" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
        <input name="designation" placeholder="Designation" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
        <input name="phone" placeholder="Phone" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
        <input name="email" placeholder="Email" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
        <input name="salary" type="number" placeholder="Salary" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
      </div>
      {message && (
        <div className={`p-3 rounded-xl text-sm flex items-center gap-2 ${message.type === "success" ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300" : "bg-red-500/10 border border-red-500/30 text-red-300"}`}>
          {message.type === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          {message.text}
        </div>
      )}
      <div className="flex justify-end">
        <button type="submit" disabled={isPending} className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-50 text-white text-sm font-semibold flex items-center gap-2">
          {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          Add Staff
        </button>
      </div>
    </form>
  );
}

export function DeleteStaffButton({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition();
  function handleDelete() {
    const fd = new FormData();
    fd.set("id", id);
    startTransition(async () => {
      await deleteStaffAction(fd);
    });
  }
  return (
    <button type="button" onClick={handleDelete} disabled={isPending} className="text-xs text-rose-400 hover:text-rose-300 disabled:opacity-50">
      {isPending ? "..." : "Delete"}
    </button>
  );
}