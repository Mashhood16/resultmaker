"use client";

import { Download } from "lucide-react";
import jsPDF from "jspdf";

export function PayslipButton({
  staffName,
  designation,
  month,
  baseSalary,
  deductions,
  netAmount,
  status,
}: {
  staffName: string;
  designation: string | null;
  month: string;
  baseSalary: number;
  deductions: number;
  netAmount: number;
  status: string;
}) {
  function download() {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("PAYSLIP", 105, 20, { align: "center" });
    doc.setFontSize(11);
    doc.text(`Month: ${month}`, 20, 40);
    doc.text(`Staff: ${staffName}`, 20, 50);
    doc.text(`Designation: ${designation || "—"}`, 20, 60);
    doc.text(`Base Salary: ${baseSalary.toLocaleString()}`, 20, 75);
    doc.text(`Deductions: ${deductions.toLocaleString()}`, 20, 85);
    doc.text(`Net Amount: ${netAmount.toLocaleString()}`, 20, 95);
    doc.text(`Status: ${status}`, 20, 105);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, 115);
    doc.save(`Payslip_${staffName.replace(/\s+/g, "_")}_${month}.pdf`);
  }
  return (
    <button onClick={download} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
      <Download className="w-3.5 h-3.5" /> Payslip
    </button>
  );
}