"use client";

import { Download } from "lucide-react";
import jsPDF from "jspdf";

export function PayrollBulkButton({
  rows,
  month,
}: {
  rows: { staffName: string; designation: string | null; baseSalary: number; deductions: number; netAmount: number; status: string }[];
  month: string;
}) {
  function download() {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("PAYROLL REGISTER", 105, 20, { align: "center" });
    doc.setFontSize(11);
    doc.text(`Month: ${month}`, 20, 35);
    let y = 50;
    doc.text("Staff", 20, y);
    doc.text("Designation", 70, y);
    doc.text("Base", 120, y);
    doc.text("Ded.", 145, y);
    doc.text("Net", 170, y);
    y += 8;
    rows.forEach((r) => {
      doc.text(r.staffName.slice(0, 22), 20, y);
      doc.text((r.designation || "—").slice(0, 18), 70, y);
      doc.text(r.baseSalary.toLocaleString(), 120, y);
      doc.text(r.deductions.toLocaleString(), 145, y);
      doc.text(r.netAmount.toLocaleString(), 170, y);
      y += 7;
      if (y > 280) { doc.addPage(); y = 20; }
    });
    doc.save(`Payroll_${month}.pdf`);
  }
  return (
    <button
      onClick={download}
      disabled={rows.length === 0}
      className="px-4 py-2 rounded-xl bg-accent hover:bg-accent/80 disabled:opacity-50 text-foreground text-sm font-medium flex items-center gap-2"
    >
      <Download className="w-4 h-4" /> All Payslips PDF
    </button>
  );
}