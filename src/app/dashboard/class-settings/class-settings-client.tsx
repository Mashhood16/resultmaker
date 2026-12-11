"use client";

import { useState, useTransition } from "react";
import { updateClassSettingsAction } from "./actions";
import { Loader2, CheckCircle2, Settings2 } from "lucide-react";
import { EmptyState } from "@/components/empty-state";

type ClassRow = { id: string; name: string; branchId: string | null; shift: string | null; session: string | null };
type Branch = { id: string; name: string };

export function ClassSettingsClient({ classes, branches }: { classes: ClassRow[]; branches: Branch[] }) {
  const [pending, setPending] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    setPending(id);
    const fd = new FormData(e.currentTarget);
    fd.set("classId", id);
    startTransition(async () => {
      await updateClassSettingsAction(fd);
      setPending(null);
      setSaved(id);
      setTimeout(() => setSaved(null), 2000);
    });
  }

  return (
    <div className="space-y-3">
      {classes.map((c) => (
        <form key={c.id} onSubmit={(e) => handleSubmit(e, c.id)} className="bg-card/70 border border-border rounded-2xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
          <input type="hidden" name="classId" value={c.id} />
          <div className="md:col-span-1">
            <div className="text-xs text-muted-foreground mb-1">Class</div>
            <div className="font-medium text-foreground">{c.name}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Branch</div>
            <select name="branchId" defaultValue={c.branchId || ""} className="w-full px-2.5 py-2 rounded-lg bg-background border border-border text-foreground text-sm">
              <option value="">—</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Shift</div>
            <select name="shift" defaultValue={c.shift || ""} className="w-full px-2.5 py-2 rounded-lg bg-background border border-border text-foreground text-sm">
              <option value="">—</option>
              <option value="MORNING">Morning</option>
              <option value="EVENING">Evening</option>
              <option value="AFTERNOON">Afternoon</option>
            </select>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Session</div>
            <input name="session" defaultValue={c.session || ""} placeholder="2024-25" className="w-full px-2.5 py-2 rounded-lg bg-background border border-border text-foreground text-sm" />
          </div>
          <div>
            <button type="submit" disabled={pending === c.id} className="w-full px-3 py-2 rounded-lg bg-primary hover:bg-primary/90 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-1">
              {pending === c.id && <Loader2 className="w-3 h-3 animate-spin" />}
              {saved === c.id ? <CheckCircle2 className="w-4 h-4" /> : "Save"}
            </button>
          </div>
        </form>
      ))}
      {classes.length === 0 && (
        <EmptyState icon={Settings2} title="No classes yet" description="Create classes via roster upload first." />
      )}
    </div>
  );
}