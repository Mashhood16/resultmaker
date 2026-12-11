"use client";

import { Download } from "lucide-react";

export function FinanceExportButton({
  rows,
}: {
  rows: { month: string; revenue: number; expenses: number; profit: number }[];
}) {
  function exportCsv() {
    const header = "Month,Revenue,Expenses,Profit";
    const body = rows.map((r) => `${r.month},${r.revenue},${r.expenses},${r.profit}`).join("\n");
    const csv = header + "\n" + body;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Finance_PL.csv`;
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