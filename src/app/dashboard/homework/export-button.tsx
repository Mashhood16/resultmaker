"use client";

import { Download } from "lucide-react";

export function ExportHomeworkButton({
  rows,
}: {
  rows: { title: string; className: string; subjectName: string; dueDate: string | null; description: string | null }[];
}) {
  function exportCsv() {
    const header = "Title,Class,Subject,Due Date,Description";
    const body = rows
      .map((r) => `"${r.title}","${r.className}","${r.subjectName}","${r.dueDate || ""}","${(r.description || "").replace(/"/g, "'")}"`)
      .join("\n");
    const csv = header + "\n" + body;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Homework.csv`;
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