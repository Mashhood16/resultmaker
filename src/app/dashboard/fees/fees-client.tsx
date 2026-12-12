"use client";

import { useState, useTransition } from "react";
import { generateFeesAction, toggleFeePaidAction } from "./actions";
import { Loader2, CheckCircle2, AlertCircle, Receipt, Download } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import jsPDF from "jspdf";

type Invoice = { id: string; studentName: string; amount: number; status: string };

export function FeesClient({
  classId,
  month,
  invoices,
  total,
  paid,
}: {
  classId: string;
  month: string;
  invoices: Invoice[];
  total: number;
  paid: number;
}) {
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [toggling, setToggling] = useState<string | null>(null);

  function downloadAllInvoices() {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("FEE INVOICES", 105, 20, { align: "center" });
    doc.setFontSize(11);
    doc.text(`Month: ${month}`, 20, 35);
    doc.text(`Class: ${classId}`, 20, 45);
    let y = 60;
    doc.text("Student", 20, y);
    doc.text("Amount", 120, y);
    doc.text("Status", 170, y);
    y += 8;
    invoices.forEach((inv) => {
      doc.text(inv.studentName.slice(0, 40), 20, y);
      doc.text(inv.amount.toLocaleString(), 120, y);
      doc.text(inv.status, 170, y);
      y += 7;
      if (y > 280) { doc.addPage(); y = 20; }
    });
    doc.save(`Invoices_${month}.pdf`);
  }

  function downloadInvoice(inv: Invoice, month: string) {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("FEE INVOICE", 105, 20, { align: "center" });
    doc.setFontSize(11);
    doc.text(`Month: ${month}`, 20, 40);
    doc.text(`Student: ${inv.studentName}`, 20, 50);
    doc.text(`Amount: ${inv.amount.toLocaleString()}`, 20, 60);
    doc.text(`Status: ${inv.status}`, 20, 70);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, 80);
    doc.save(`Invoice_${inv.studentName.replace(/\s+/g, "_")}_${month}.pdf`);
  }

  function handleGenerate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    const form = e.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      await generateFeesAction(fd);
      setMessage({ type: "success", text: "Fees generated." });
    });
  }

  function handleToggle(id: string, status: string) {
    setToggling(id);
    const fd = new FormData();
    fd.set("id", id);
    fd.set("status", status);
    startTransition(async () => {
      await toggleFeePaidAction(fd);
      setToggling(null);
    });
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleGenerate} className="bg-card/70 border border-border rounded-2xl p-6 space-y-4">
        <input type="hidden" name="classId" value={classId} />
        <input type="hidden" name="month" value={month} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input name="amount" type="number" step="0.01" required placeholder="Fee amount per student" className="px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm" />
          <div className="flex items-end gap-2">
            <button type="submit" disabled={isPending || !classId} className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-50 text-white text-sm font-semibold flex items-center gap-2">
              {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Generate Fees for {month}
            </button>
            <button type="button" onClick={downloadAllInvoices} disabled={invoices.length === 0} className="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent/80 disabled:opacity-50 text-foreground text-sm font-medium flex items-center gap-2">
              <Download className="w-4 h-4" /> All Invoices PDF
            </button>
          </div>
        </div>
        {message && (
          <div className="p-3 rounded-xl text-sm flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {message.text}
          </div>
        )}
      </form>

      <div className="flex items-center gap-4 text-sm">
        <span className="text-muted-foreground">Total: <span className="text-foreground font-semibold">{total.toLocaleString()}</span></span>
        <span className="text-muted-foreground">Paid: <span className="text-emerald-400 font-semibold">{paid.toLocaleString()}</span></span>
        <span className="text-muted-foreground">Outstanding: <span className="text-amber-400 font-semibold">{(total - paid).toLocaleString()}</span></span>
      </div>

      {invoices.length === 0 ? (
        <EmptyState icon={Receipt} title="No invoices for this class/month" description="Generate fees above to create invoices." />
      ) : (
        <div className="bg-card/70 border border-border rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase text-muted-foreground bg-background/60">
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-3 px-4 font-medium text-foreground">{inv.studentName}</td>
                  <td className="py-3 px-4">{inv.amount.toLocaleString()}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${inv.status === "PAID" ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}`}>{inv.status}</span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <button onClick={() => downloadInvoice(inv, month)} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
                        <Download className="w-3.5 h-3.5" /> Invoice
                      </button>
                      <button
                        onClick={() => handleToggle(inv.id, inv.status === "PAID" ? "UNPAID" : "PAID")}
                        disabled={toggling === inv.id}
                        className="text-xs text-primary hover:text-primary/80 disabled:opacity-50"
                      >
                        {toggling === inv.id ? "..." : inv.status === "PAID" ? "Mark Unpaid" : "Mark Paid"}
                      </button>
                    </div>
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