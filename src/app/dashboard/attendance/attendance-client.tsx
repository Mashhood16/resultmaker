"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  QrCode,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  XCircle,
  Printer,
  Send,
  Loader2,
  ScanLine,
} from "lucide-react";
import {
  getAttendanceBoardAction,
  markAttendanceByQrAction,
  sendAbsenteeAlertsAction,
  setManualAttendanceAction,
  getMonthlyAttendanceSummaryAction,
} from "./actions";

interface AttendanceRow {
  studentId: string;
  name: string;
  rollNumber: string | null;
  section: string | null;
  hasPhone: boolean;
  qrPayload: string;
  qrDataUrl: string;
  status: "PRESENT" | "LATE" | "ABSENT" | null;
  method: string | null;
  checkedInAt: string | null;
}

export function AttendanceClient({
  classes,
}: {
  classes: Array<{ id: string; name: string }>;
}) {
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || "");
  const [dateStr, setDateStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [scanInput, setScanInput] = useState("");
  const [scanStatus, setScanStatus] = useState<"PRESENT" | "LATE">("PRESENT");
  const [showQrCards, setShowQrCards] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [exportMonth, setExportMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [exportingMonth, setExportingMonth] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastScannedRef = useRef<{ code: string; at: number } | null>(null);

  const loadBoard = useCallback(async () => {
    if (!selectedClassId) return;
    setLoading(true);
    try {
      const data = await getAttendanceBoardAction(selectedClassId, dateStr);
      setRows(data);
    } catch {
      toast.error("Failed to load attendance board.");
    } finally {
      setLoading(false);
    }
  }, [selectedClassId, dateStr]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const handleQrValue = useCallback(
    async (value: string) => {
      if (!selectedClassId || !value.trim()) return;
      const now = Date.now();
      if (
        lastScannedRef.current &&
        lastScannedRef.current.code === value &&
        now - lastScannedRef.current.at < 2500
      ) {
        return;
      }
      lastScannedRef.current = { code: value, at: now };

      const res = await markAttendanceByQrAction(value, selectedClassId, dateStr, scanStatus);
      if (res.success) {
        toast.success(`${res.studentName} marked ${res.status}`);
        loadBoard();
      } else {
        toast.error(res.error || "QR check-in failed.");
      }
    },
    [selectedClassId, dateStr, scanStatus, loadBoard]
  );

  async function startCamera() {
    if (typeof window === "undefined" || !("BarcodeDetector" in window)) {
      toast.error("Camera QR scanning requires Chrome/Edge/Android. Use the Roll # / QR input box below.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);

      // @ts-expect-error BarcodeDetector is experimental in TypeScript DOM lib
      const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
      const tick = async () => {
        if (!streamRef.current || !videoRef.current) return;
        try {
          const barcodes = await detector.detect(videoRef.current);
          if (barcodes.length > 0 && barcodes[0].rawValue) {
            await handleQrValue(barcodes[0].rawValue);
          }
        } catch {
          // Ignore single frame errors
        }
        if (streamRef.current) {
          requestAnimationFrame(tick);
        }
      };
      requestAnimationFrame(tick);
    } catch {
      toast.error("Could not access camera. Check browser permissions.");
      stopCamera();
    }
  }

  async function exportMonthlyCsv() {
    if (!selectedClassId) return;
    setExportingMonth(true);
    try {
      const data = await getMonthlyAttendanceSummaryAction(selectedClassId, exportMonth);
      const header = "Roll #,Name,Section,Present,Late,Absent,Total";
      const body = data
        .map((r) => `${r.rollNumber || ""},"${r.name}",${r.section || ""},${r.present},${r.late},${r.absent},${r.total}`)
        .join("\n");
      const csv = header + "\n" + body;
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Attendance_${exportMonth}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to export monthly attendance.");
    } finally {
      setExportingMonth(false);
    }
  }

  const presentCount = rows.filter((r) => r.status === "PRESENT").length;
  const lateCount = rows.filter((r) => r.status === "LATE").length;
  const absentCount = rows.filter((r) => r.status === "ABSENT").length;
  const unmarkedCount = rows.filter((r) => !r.status).length;

  if (classes.length === 0) {
    return (
      <div className="p-8 rounded-2xl bg-card/70 border border-border text-muted-foreground text-sm">
        No classes found. Create a class and add students in the Student Roster first.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 bg-card/70 border border-border p-4 rounded-2xl">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Class</label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-background border border-border text-foreground text-sm"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Date</label>
            <input
              type="date"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-background border border-border text-foreground text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowQrCards((v) => !v)}
            className="px-3.5 py-2 rounded-xl bg-accent hover:bg-accent/80 text-foreground text-xs font-semibold flex items-center gap-1.5"
          >
            <QrCode className="w-4 h-4" />
            {showQrCards ? "Hide QR Cards" : "Print Student QR Cards"}
          </button>

          <button
            type="button"
            disabled={isPending || absentCount === 0}
            onClick={() => {
              startTransition(async () => {
                const res = await sendAbsenteeAlertsAction(selectedClassId, dateStr);
                if (res.success) {
                  toast.success(`Queued ${res.queued} absentee WhatsApp alerts.`);
                } else {
                  toast.error(res.error || "Could not queue absentee alerts.");
                }
              });
            }}
            className="px-3.5 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            Alert Absentees ({absentCount})
          </button>

          <input
            type="month"
            value={exportMonth}
            onChange={(e) => setExportMonth(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground"
          />
          <button
            type="button"
            disabled={exportingMonth}
            onClick={exportMonthlyCsv}
            className="px-3 py-1.5 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {exportingMonth ? "Exporting..." : "Monthly CSV"}
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
          <div className="text-xs text-emerald-300">Present</div>
          <div className="text-2xl font-bold text-foreground mt-0.5">{presentCount}</div>
        </div>
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
          <div className="text-xs text-amber-300">Late</div>
          <div className="text-2xl font-bold text-foreground mt-0.5">{lateCount}</div>
        </div>
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20">
          <div className="text-xs text-rose-300">Absent</div>
          <div className="text-2xl font-bold text-foreground mt-0.5">{absentCount}</div>
        </div>
        <div className="p-4 rounded-xl bg-accent/60 border border-border">
          <div className="text-xs text-muted-foreground">Not Marked</div>
          <div className="text-2xl font-bold text-foreground mt-0.5">{unmarkedCount}</div>
        </div>
      </div>

      {/* QR Scanner Panel */}
      <div className="bg-card/70 border border-border rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <ScanLine className="w-4 h-4 text-indigo-400" />
            QR Check-in Scanner
          </div>
          <div className="flex items-center gap-2">
            <select
              value={scanStatus}
              onChange={(e) => setScanStatus(e.target.value as "PRESENT" | "LATE")}
              className="px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground"
            >
              <option value="PRESENT">Mark as PRESENT</option>
              <option value="LATE">Mark as LATE</option>
            </select>
            {cameraActive ? (
              <button
                type="button"
                onClick={stopCamera}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <CameraOff className="w-3.5 h-3.5" />
                Stop Camera
              </button>
            ) : (
              <button
                type="button"
                onClick={startCamera}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" />
                Open QR Camera
              </button>
            )}
          </div>
        </div>

        {cameraActive && (
          <div className="rounded-xl overflow-hidden border border-indigo-500/40 bg-black max-w-sm">
            <video ref={videoRef} className="w-full h-56 object-cover" muted playsInline />
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = scanInput;
            setScanInput("");
            handleQrValue(val);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={scanInput}
            onChange={(e) => setScanInput(e.target.value)}
            placeholder="Scan QR code or type Roll Number (e.g. 101) and press Enter..."
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
          >
            Check In
          </button>
        </form>
      </div>

      {/* Printable QR Cards */}
      {showQrCards && (
        <div className="bg-card/70 border border-border rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">Student QR ID Badges</h3>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Badges
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {rows.map((r) => (
              <div
                key={r.studentId}
                className="p-3 rounded-xl bg-white text-slate-900 flex flex-col items-center text-center border"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.qrDataUrl} alt={`QR for ${r.name}`} className="w-28 h-28" />
                <div className="font-bold text-xs mt-1">{r.name}</div>
                <div className="text-[11px] text-muted-foreground">
                  Roll #{r.rollNumber || "—"} {r.section ? `• Sec ${r.section}` : ""}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Daily Roll Call Table */}
      <div className="bg-card/70 border border-border rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-border bg-background/60 text-xs uppercase text-muted-foreground">
                  <th className="py-3 px-4">Roll #</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Check-in</th>
                  <th className="py-3 px-4 text-right">Mark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => (
                  <tr key={r.studentId} className="hover:bg-accent/30">
                    <td className="py-3 px-4 font-mono text-muted-foreground">{r.rollNumber || "—"}</td>
                    <td className="py-3 px-4 font-medium text-foreground">
                      {r.name}
                      {r.section && <span className="text-xs text-muted-foreground ml-2">Sec {r.section}</span>}
                    </td>
                    <td className="py-3 px-4">
                      {r.status === "PRESENT" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" /> Present
                        </span>
                      )}
                      {r.status === "LATE" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300">
                          <Clock className="w-3 h-3" /> Late
                        </span>
                      )}
                      {r.status === "ABSENT" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-300">
                          <XCircle className="w-3 h-3" /> Absent
                        </span>
                      )}
                      {!r.status && <span className="text-xs text-muted-foreground">Not marked</span>}
                    </td>
                    <td className="py-3 px-4 text-xs text-muted-foreground">
                      {r.checkedInAt
                        ? `${new Date(r.checkedInAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} (${r.method})`
                        : "—"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex gap-1.5">
                        {(["PRESENT", "LATE", "ABSENT"] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={async () => {
                              const res = await setManualAttendanceAction(r.studentId, dateStr, st);
                              if (res.success) loadBoard();
                              else toast.error(res.error || "Failed");
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                              r.status === st
                                ? st === "PRESENT"
                                  ? "bg-emerald-600 text-white"
                                  : st === "LATE"
                                  ? "bg-amber-600 text-white"
                                  : "bg-rose-600 text-white"
                                : "bg-accent text-muted-foreground hover:bg-accent/80"
                            }`}
                          >
                            {st[0] + st.slice(1).toLowerCase()}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
