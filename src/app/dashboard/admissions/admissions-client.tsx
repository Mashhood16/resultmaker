"use client";

import { useState, useTransition } from "react";
import { addApplicantAction, updateApplicantStatusAction, deleteApplicantAction } from "./actions";
import { Loader2, CheckCircle2, AlertCircle, Trash2, UserPlus } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import jsPDF from "jspdf";

type Applicant = {
  id: string;
  name: string;
  fatherName: string | null;
  phone: string | null;
  classApplied: string | null;
  status: string;
  notes: string | null;
};

export function AdmissionsClient({ applicants }: { applicants: Applicant[] }) {
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [deleting, setDeleting] = useState<string | null>(null);

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    const form = e.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      const res = await addApplicantAction(fd);
      if (res.success) {
        setMessage({ type: "success", text: res.message || "Added." });
        form.reset();
      } else {
        setMessage({ type: "error", text: res.error || "Failed." });
      }
    });
  }

  function handleStatus(id: string, status: string) {
    const fd = new FormData();
    fd.set("id", id);
    fd.set("status", status);
    startTransition(async () => {
      await updateApplicantStatusAction(fd);
    });
  }

  function handleDelete(id: string) {
    setDeleting(id);
    const fd = new FormData();
    fd.set("id", id);
    startTransition(async () => {
      await deleteApplicantAction(fd);
      setDeleting(null);
    });
  }

  function downloadPdf(a: Applicant) {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("APPLICANT SUMMARY", 105, 20, { align: "center" });
    doc.setFontSize(11);
    doc.text(`Name: ${a.name}`, 20, 40);
    doc.text(`Father Name: ${a.fatherName || "—"}`, 20, 50);
    doc.text(`Phone: ${a.phone || "—"}`, 20, 60);
    doc.text(`Class Applied: ${a.classApplied || "—"}`, 20, 70);
    doc.text(`Status: ${a.status}`, 20, 80);
    doc.text(`Notes: ${a.notes || "—"}`, 20, 90);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, 105);
    doc.save(`Applicant_${a.name.replace(/\s+/g, "_")}.pdf`);
  }

  const statusColor: Record<string, string> = {
    APPLIED: "bg-amber-500/15 text-amber-300",
    ENROLLED: "bg-emerald-500/15 text-emerald-300",
    REJECTED: "bg-rose-500/15 text-rose-300",
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-card/70 border border-border rounded-2xl p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input name="name" required placeholder="Applicant name" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
          <input name="fatherName" placeholder="Father name" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
          <input name="phone" placeholder="Phone" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
          <input name="classApplied" placeholder="Class applied for" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
        </div>
        <textarea name="notes" rows={2} placeholder="Notes" className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
        {message && (
          <div className={`p-3 rounded-xl text-sm flex items-center gap-2 ${message.type === "success" ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300" : "bg-red-500/10 border border-red-500/30 text-red-300"}`}>
            {message.type === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            {message.text}
          </div>
        )}
        <div className="flex justify-end">
          <button type="submit" disabled={isPending} className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-50 text-white text-sm font-semibold flex items-center gap-2">
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            Add Applicant
          </button>
        </div>
      </form>

      {applicants.length === 0 ? (
        <EmptyState icon={UserPlus} title="No applicants yet" description="Add an applicant above to get started." />
      ) : (
        <div className="bg-card/70 border border-border rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase text-muted-foreground bg-background/60">
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Father</th>
                <th className="py-3 px-4">Class</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {applicants.map((a) => (
                <tr key={a.id}>
                  <td className="py-3 px-4 font-medium text-foreground">{a.name}</td>
                  <td className="py-3 px-4 text-muted-foreground">{a.fatherName || "—"}</td>
                  <td className="py-3 px-4 text-muted-foreground">{a.classApplied || "—"}</td>
                  <td className="py-3 px-4">
                    <select
                      value={a.status}
                      onChange={(e) => handleStatus(a.id, e.target.value)}
                      className={`px-2 py-1 rounded-full text-xs font-semibold border-0 ${statusColor[a.status] || "bg-muted text-muted-foreground"}`}
                    >
                      <option value="APPLIED">Applied</option>
                      <option value="ENROLLED">Enrolled</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 text-right space-x-3">
                    <button onClick={() => downloadPdf(a)} className="text-xs text-indigo-400 hover:text-indigo-300">PDF</button>
                    <button onClick={() => handleDelete(a.id)} disabled={deleting === a.id} className="text-xs text-rose-400 hover:text-rose-300 disabled:opacity-50">
                      {deleting === a.id ? "..." : "Delete"}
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