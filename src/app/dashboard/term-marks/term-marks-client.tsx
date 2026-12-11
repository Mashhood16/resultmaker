"use client";

import { useState, useEffect } from "react";
import { getTermMarksStudents, saveTermMarksAction } from "../term-marks-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Save, BookOpen } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Class } from "@prisma/client";

type TermRow = { studentId: string; name: string; rollNumber: string | null; first: string; second: string; final: string };

export function TermMarksClient({ classes }: { classes: Class[] }) {
  const [selectedClassId, setSelectedClassId] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [totalMarks, setTotalMarks] = useState(100);
  const [rows, setRows] = useState<TermRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!selectedClassId) { setRows([]); return; }
    (async () => {
      setLoading(true);
      const res = await getTermMarksStudents(selectedClassId);
      if (res.success && res.students) {
        setRows(res.students.map((s: any) => ({ studentId: s.id, name: s.name, rollNumber: s.rollNumber, first: "", second: "", final: "" })));
      } else {
        toast.error(res.error || "Failed to load students");
      }
      setLoading(false);
    })();
  }, [selectedClassId]);

  function updateRow(id: string, field: "first" | "second" | "final", value: string) {
    setRows((prev) => prev.map((r) => (r.studentId === id ? { ...r, [field]: value } : r)));
  }

  async function handleSave() {
    if (!selectedClassId || !subjectName) {
      toast.error("Select class and subject.");
      return;
    }
    const terms = rows.map((r) => ({
      studentId: r.studentId,
      first: r.first === "" ? null : Number(r.first),
      second: r.second === "" ? null : Number(r.second),
      final: r.final === "" ? null : Number(r.final),
    }));
    setSaving(true);
    const res = await saveTermMarksAction({ classId: selectedClassId, subjectName, totalMarks, terms });
    setSaving(false);
    if (res.success) toast.success(res.message);
    else toast.error(res.error);
  }

  return (
    <div className="w-full max-w-5xl">
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <BookOpen className="w-5 h-5 text-indigo-400" /> Term Marks Entry
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Enter 1st Term, 2nd Term and Final Term marks for all students at once.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground uppercase">Class</Label>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-background border border-border text-sm"
              >
                <option value="">Select Class</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground uppercase">Subject</Label>
              <Input value={subjectName} onChange={(e) => setSubjectName(e.target.value)} placeholder="e.g. Mathematics" className="bg-background border-border" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground uppercase">Total Marks</Label>
              <Input type="number" value={totalMarks} onChange={(e) => setTotalMarks(Number(e.target.value))} className="bg-background border-border" />
            </div>
          </div>

          {loading && <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-indigo-400" /></div>}

          {!loading && rows.length > 0 && (
            <div className="rounded-xl border border-border overflow-hidden">
              <Table>
                <TableHeader className="bg-accent/40">
                  <TableRow>
                    <TableHead className="w-[80px] text-muted-foreground font-bold">Roll</TableHead>
                    <TableHead className="text-muted-foreground font-bold">Student</TableHead>
                    <TableHead className="w-[120px] text-center text-muted-foreground font-bold">1st Term</TableHead>
                    <TableHead className="w-[120px] text-center text-muted-foreground font-bold">2nd Term</TableHead>
                    <TableHead className="w-[120px] text-center text-muted-foreground font-bold">Final Term</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.studentId}>
                      <TableCell className="font-mono text-muted-foreground">{r.rollNumber || "-"}</TableCell>
                      <TableCell className="text-foreground font-medium">{r.name}</TableCell>
                      <TableCell><Input type="number" min={0} max={totalMarks} value={r.first} onChange={(e) => updateRow(r.studentId, "first", e.target.value)} className="text-center h-9 bg-background" /></TableCell>
                      <TableCell><Input type="number" min={0} max={totalMarks} value={r.second} onChange={(e) => updateRow(r.studentId, "second", e.target.value)} className="text-center h-9 bg-background" /></TableCell>
                      <TableCell><Input type="number" min={0} max={totalMarks} value={r.final} onChange={(e) => updateRow(r.studentId, "final", e.target.value)} className="text-center h-9 bg-background" /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {!loading && rows.length === 0 && selectedClassId && (
            <div className="text-center py-8 text-muted-foreground bg-accent/10 rounded-xl border border-dashed border-border">
              No students found in this class.
            </div>
          )}

          {rows.length > 0 && (
            <Button onClick={handleSave} disabled={saving} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white h-12 font-bold">
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
              {saving ? "Saving..." : "Save Term Marks"}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}