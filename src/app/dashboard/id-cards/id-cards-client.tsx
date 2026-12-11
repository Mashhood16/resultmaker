"use client";

import { useRef, useState } from "react";
import { Printer, Download, Palette, Eye, EyeOff } from "lucide-react";
import html2canvas from "html2canvas";

type Student = {
  id: string;
  name: string;
  urduName: string | null;
  rollNumber: string | null;
  section: string | null;
  registrationNumber: string | null;
  fatherName: string | null;
  class: { name: string };
};

type School = { name: string; logoUrl: string | null; primaryColor: string | null; tagline: string | null };

export function IdCardsClient({
  school,
  classes,
  selectedClassId,
  students,
}: {
  school: School | null;
  classes: { id: string; name: string }[];
  selectedClassId: string | undefined;
  students: Student[];
}) {
  const [accent, setAccent] = useState(school?.primaryColor || "#4f46e5");
  const [showPhoto, setShowPhoto] = useState(true);
  const [showUrdu, setShowUrdu] = useState(true);
  const [showFather, setShowFather] = useState(true);
  const [showReg, setShowReg] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  async function downloadCard(id: string, name: string) {
    const el = cardRefs.current[id];
    if (!el) return;
    setDownloading(id);
    try {
      const canvas = await html2canvas(el, { scale: 3, backgroundColor: "#ffffff", useCORS: true });
      const link = document.createElement("a");
      link.download = `IDCard_${name.replace(/\s+/g, "_")}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setDownloading(null);
    }
  }

  const accentText = accent;

  return (
    <div className="space-y-6">
      {/* Design controls */}
      <div className="no-print bg-card/70 border border-border rounded-2xl p-4 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-muted-foreground" />
          <label className="text-xs text-muted-foreground">Accent</label>
          <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="w-8 h-8 rounded cursor-pointer border border-border bg-transparent" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: "photo", label: "Photo", val: showPhoto, set: setShowPhoto },
            { key: "urdu", label: "Urdu Name", val: showUrdu, set: setShowUrdu },
            { key: "father", label: "Father", val: showFather, set: setShowFather },
            { key: "reg", label: "Reg #", val: showReg, set: setShowReg },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => t.set(!t.val)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                t.val ? "bg-primary/10 text-primary border-primary/30" : "bg-muted/40 text-muted-foreground border-border"
              }`}
            >
              {t.val ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              {t.label}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center gap-2"
          >
            <Printer className="w-4 h-4" /> Print All
          </button>
        </div>
      </div>

      {/* Class filter */}
      <div className="no-print flex items-center gap-3">
        <form method="get" className="flex items-center gap-2">
          <select
            name="classId"
            defaultValue={selectedClassId}
            className="px-3 py-2 rounded-xl border border-border bg-card text-foreground text-sm"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button type="submit" className="px-3 py-2 rounded-xl bg-accent hover:bg-accent/80 text-foreground text-sm font-medium">
            Filter
          </button>
        </form>
      </div>

      {students.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground bg-card/40 rounded-3xl border border-border border-dashed">
          No students found for the selected class.
        </div>
      ) : (
        <div className="id-card-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {students.map((s) => (
            <div key={s.id} className="flex flex-col items-center gap-3">
              <div
                ref={(el) => { cardRefs.current[s.id] = el; }}
                className="id-card bg-white text-black rounded-2xl overflow-hidden shadow-lg border border-zinc-200 w-[85mm] mx-auto"
                style={{ aspectRatio: "85/54" }}
              >
                {/* Header band */}
                <div className="flex items-center gap-3 px-4 py-2.5 text-white" style={{ backgroundColor: accent }}>
                  <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center overflow-hidden shrink-0">
                    {school?.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={school.logoUrl} alt={school?.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-bold text-sm">{(school?.name || "S").slice(0, 1).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm leading-tight truncate">{school?.name}</div>
                    <div className="text-[9px] opacity-90 truncate">{school?.tagline || "Student Identity Card"}</div>
                  </div>
                </div>

                <div className="p-4 flex gap-3 flex-1">
                  {showPhoto && (
                    <div className="w-20 h-24 bg-zinc-100 rounded-lg flex items-center justify-center text-zinc-400 text-xs border border-zinc-200 shrink-0 overflow-hidden">
                      <div className="text-center">
                        <div className="text-2xl mb-0.5">📷</div>
                        <div className="text-[9px]">Photo</div>
                      </div>
                    </div>
                  )}
                  <div className="flex-1 space-y-1.5 text-xs">
                    <div>
                      <div className="text-[8px] uppercase tracking-wider text-zinc-500 font-bold">Student Name</div>
                      <div className="font-bold text-sm leading-tight">{s.name}</div>
                    </div>
                    {showUrdu && s.urduName && (
                      <div>
                        <div className="text-[8px] uppercase tracking-wider text-zinc-500 font-bold">Urdu Name</div>
                        <div className="font-semibold">{s.urduName}</div>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="text-[8px] uppercase tracking-wider text-zinc-500 font-bold">Roll #</div>
                        <div className="font-semibold">{s.rollNumber || "—"}</div>
                      </div>
                      <div>
                        <div className="text-[8px] uppercase tracking-wider text-zinc-500 font-bold">Class</div>
                        <div className="font-semibold">{s.class.name}{s.section ? `-${s.section}` : ""}</div>
                      </div>
                    </div>
                    {showFather && s.fatherName && (
                      <div>
                        <div className="text-[8px] uppercase tracking-wider text-zinc-500 font-bold">Father&apos;s Name</div>
                        <div className="font-semibold truncate">{s.fatherName}</div>
                      </div>
                    )}
                    {showReg && (
                      <div>
                        <div className="text-[8px] uppercase tracking-wider text-zinc-500 font-bold">Reg #</div>
                        <div className="font-semibold">{s.registrationNumber || s.id.slice(0, 8)}</div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 py-1.5 border-t border-zinc-200 flex items-center justify-between text-[8px] text-zinc-500">
                  <span>Valid: {new Date().getFullYear()}</span>
                  <span className="font-mono">{s.id.slice(0, 10).toUpperCase()}</span>
                </div>
              </div>

              <button
                onClick={() => downloadCard(s.id, s.name)}
                disabled={downloading === s.id}
                className="no-print px-3 py-1.5 rounded-xl bg-accent hover:bg-accent/80 text-foreground text-xs font-medium flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                {downloading === s.id ? "Saving..." : "Download PNG"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}