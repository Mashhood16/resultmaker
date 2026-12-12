"use client";

import { useState, useTransition } from "react";
import { addBranchAction, deleteBranchAction } from "./actions";
import { Loader2, CheckCircle2, AlertCircle, Trash2, Building2 } from "lucide-react";
import { EmptyState } from "@/components/empty-state";

type Branch = { id: string; name: string; address: string | null };

export function BranchesClient({ branches }: { branches: Branch[] }) {
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [deleting, setDeleting] = useState<string | null>(null);

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    const form = e.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      const res = await addBranchAction(fd);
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
      await deleteBranchAction(fd);
      setDeleting(null);
    });
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-card/70 border border-border rounded-2xl p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input name="name" required placeholder="Branch name" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
          <input name="address" placeholder="Address (optional)" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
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
            Add Branch
          </button>
        </div>
      </form>

      {branches.length === 0 ? (
        <EmptyState icon={Building2} title="No branches yet" description="Add a branch above to get started." />
      ) : (
        <div className="bg-card/70 border border-border rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase text-muted-foreground bg-background/60">
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Address</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {branches.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 px-4 font-medium text-foreground">{b.name}</td>
                  <td className="py-3 px-4 text-muted-foreground">{b.address || "—"}</td>
                  <td className="py-3 px-4 text-right">
                    <button onClick={() => handleDelete(b.id)} disabled={deleting === b.id} className="text-xs text-rose-400 hover:text-rose-300 disabled:opacity-50">
                      {deleting === b.id ? "..." : "Delete"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}