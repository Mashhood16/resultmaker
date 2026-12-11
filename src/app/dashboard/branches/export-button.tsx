"use client";

import { Download } from "lucide-react";

export function ExportBranchesButton({
  rows,
}: {
  rows: { name: string; address: string | null }[];
}) {
  function exportCsv() {
    const header = "Name,Address";
    const body = rows.map((r) => `"${r.name}","${r.address || ""}"`).join("\n");
    const csv = header + "\n" + body;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Branches.csv`;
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