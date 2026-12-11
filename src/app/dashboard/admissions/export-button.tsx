"use client";

import { Download } from "lucide-react";

export function ExportApplicantsButton({
  rows,
}: {
  rows: { name: string; fatherName: string | null; phone: string | null; classApplied: string | null; status: string }[];
}) {
  function exportCsv() {
    const header = "Name,Father,Phone,Class Applied,Status";
    const body = rows
      .map((r) => `"${r.name}","${r.fatherName || ""}","${r.phone || ""}","${r.classApplied || ""}","${r.status}"`)
      .join("\n");
    const csv = header + "\n" + body;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Admissions.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <button
      onClick={exportCsv}
      className="px-4 py-2 rounded-xl bg-accent hover:bg-accent/80 text-foreground text-sm font-medium flex items-center gap-2"
    >
      <Download className="w-4 h-4" /> Export CSV
    </button>
  );
}