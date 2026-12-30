"use client";

import { useState, useTransition } from "react";
import { addClassTest, deleteClassTest } from "./actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, Trash2, Calendar, Plus } from "lucide-react";
import { EmptyState } from "@/components/empty-state";

type Item = {
  id: string;
  title: string;
  className: string;
  subjectName: string;
  testDate: string | null;
  syllabus: string | null;
};

export function ClassTestsClient({
  classes,
  subjects,
  items,
}: {
  classes: { id: string; name: string }[];
  subjects: { id: string; name: string }[];
  items: Item[];
}) {
  const [isPending, startTransition] = useTransition();
  const [deleting, setDeleting] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [testDate, setTestDate] = useState("");
  const [syllabus, setSyllabus] = useState("");

  function resetForm() {
    setTitle("");
    setClassId("");
    setSubjectId("");
    setTestDate("");
    setSyllabus("");
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Title is required.");
      return;
    }
    const fd = new FormData();
    fd.set("title", title.trim());
    fd.set("classId", classId);
    fd.set("subjectId", subjectId);
    fd.set("testDate", testDate);
    fd.set("syllabus", syllabus.trim());

    startTransition(async () => {
      const res = await addClassTest(fd);
      if (res.success) {
        toast.success("Class test added.");
        resetForm();
      } else {
        toast.error(res.error || "Failed to add.");
      }
    });
  }

  function handleDelete(id: string) {
    if (!confirm("Delete this class test?")) return;
    setDeleting(id);
    const fd = new FormData();
    fd.set("id", id);
    startTransition(async () => {
      const res = await deleteClassTest(fd);
      setDeleting(null);
      if (res && !res.success) toast.error(res.error || "Failed to delete.");
      else toast.success("Deleted.");
    });
  }

  return (
    <div className="space-y-8">
      <Card className="bg-card border-border shadow-2xl overflow-hidden relative">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-500" />
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-400" />
            Add Class Test
          </CardTitle>
          <CardDescription>Schedule an in-class test and its syllabus for a class.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="space-y-6">
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Chapter 3 Quiz" required />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Class</Label>
                <Select value={classId} onValueChange={(v) => setClassId(v ?? "")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a class">
                      {classId ? (classes.find((c) => c.id === classId)?.name || "Select a class") : "Select a class"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {classes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Subject</Label>
                <Select value={subjectId} onValueChange={(v) => setSubjectId(v ?? "")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a subject">
                      {subjectId ? (subjects.find((s) => s.id === subjectId)?.name || "Select a subject") : "Select a subject"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Test Date</Label>
              <Input type="date" value={testDate} onChange={(e) => setTestDate(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label>Syllabus / Topics</Label>
              <Textarea rows={5} value={syllabus} onChange={(e) => setSyllabus(e.target.value)} placeholder="Topics covered in this test..." />
            </div>

            <div className="flex gap-3">
              <Button type="submit" disabled={isPending} className="flex-1 text-white">
                {isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin text-white" /> : <Plus className="w-4 h-4 mr-2 text-white" />}
                Add Class Test
              </Button>
              <Button type="button" variant="outline" onClick={resetForm} className="text-foreground">
                Clear
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {items.length === 0 ? (
        <EmptyState icon={Calendar} title="No class tests yet" description="Schedule a class test above to get started." />
      ) : (
        <div className="space-y-3">
          {items.map((i) => (
            <Card key={i.id} className="bg-card/70 border-border">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="font-semibold text-foreground flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-400 shrink-0" />
                    {i.title}
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(i.id)} disabled={deleting === i.id} className="text-rose-400 hover:text-rose-300 h-8 px-2">
                    {deleting === i.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  </Button>
                </div>
                <div className="text-xs text-muted-foreground mb-2 flex flex-wrap items-center gap-2">
                  <span className="bg-primary/10 text-primary text-[10px] px-2 py-0.5 rounded-full">{i.className}</span>
                  <span className="bg-primary/10 text-primary text-[10px] px-2 py-0.5 rounded-full">{i.subjectName}</span>
                  {i.testDate && <span className="bg-primary/10 text-primary text-[10px] px-2 py-0.5 rounded-full">{new Date(i.testDate).toLocaleDateString()}</span>}
                </div>
                {i.syllabus && <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap mt-2">{i.syllabus}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
