"use client";

import { useState, useTransition } from "react";
import { addLessonPlanAction, deleteLessonPlanAction } from "./actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, Trash2, BookOpen, Calendar } from "lucide-react";
import { EmptyState } from "@/components/empty-state";

type Plan = {
  id: string;
  title: string;
  content: string | null;
  className: string;
  subjectName: string;
  planDate: string | null;
};

export function LessonPlansClient({
  classes,
  subjects,
  plans,
}: {
  classes: { id: string; name: string }[];
  subjects: { id: string; name: string }[];
  plans: Plan[];
}) {
  const [isPending, startTransition] = useTransition();
  const [deleting, setDeleting] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [planDate, setPlanDate] = useState("");
  const [classId, setClassId] = useState("all-classes");
  const [subjectId, setSubjectId] = useState("all-subjects");
  const [content, setContent] = useState("");

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Title is required.");
      return;
    }
    const fd = new FormData();
    fd.set("title", title.trim());
    fd.set("planDate", planDate);
    fd.set("classId", classId === "all-classes" ? "" : classId);
    fd.set("subjectId", subjectId === "all-subjects" ? "" : subjectId);
    fd.set("content", content.trim());
    startTransition(async () => {
      const res = await addLessonPlanAction(fd);
      if (res.success) {
        toast.success(res.message || "Lesson plan added.");
        setTitle("");
        setPlanDate("");
        setContent("");
      } else {
        toast.error(res.error || "Failed to add.");
      }
    });
  }

  function handleDelete(id: string) {
    if (!confirm("Delete this lesson plan?")) return;
    setDeleting(id);
    const fd = new FormData();
    fd.set("id", id);
    startTransition(async () => {
      const res = await deleteLessonPlanAction(fd);
      setDeleting(null);
      if (res && !res.success) toast.error(res.error || "Failed to delete.");
      else toast.success("Deleted.");
    });
  }

  return (
    <div className="space-y-8">
      <Card className="bg-card border-border shadow-2xl overflow-hidden relative">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 to-blue-500" />
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" />
            Add Lesson Plan
          </CardTitle>
          <CardDescription>Plan a lesson by class and subject.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Introduction to Fractions"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Plan Date (Optional)</Label>
                <Input
                  type="date"
                  value={planDate}
                  onChange={(e) => setPlanDate(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Class</Label>
                <Select value={classId} onValueChange={(v) => setClassId(v ?? "")}>
                  <SelectTrigger>
                    <SelectValue placeholder="All classes">
                      {classId === "all-classes" ? "All classes" : (classes.find((c) => c.id === classId)?.name || "All classes")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all-classes">All classes</SelectItem>
                    {classes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Subject (Optional)</Label>
                <Select value={subjectId} onValueChange={(v) => setSubjectId(v ?? "all-subjects")}>
                  <SelectTrigger>
                    <SelectValue placeholder="All subjects">
                      {subjectId === "all-subjects" ? "All subjects" : (subjects.find((s) => s.id === subjectId)?.name || "All subjects")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all-subjects">All subjects</SelectItem>
                    {subjects.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Lesson Content / Notes</Label>
              <Textarea
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Lesson objectives, activities, materials needed..."
              />
            </div>

            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <BookOpen className="w-4 h-4 mr-2" />}
              Add Lesson Plan
            </Button>
          </form>
        </CardContent>
      </Card>

      {plans.length === 0 ? (
        <EmptyState icon={BookOpen} title="No lesson plans yet" description="Add a lesson plan above to get started." />
      ) : (
        <div className="space-y-3">
          {plans.map((p) => (
            <Card key={p.id} className="bg-card/70 border-border">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="font-semibold text-foreground flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-indigo-400 shrink-0" />
                    {p.title}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(p.id)}
                    disabled={deleting === p.id}
                    className="text-rose-400 hover:text-rose-300 h-8 px-2"
                  >
                    {deleting === p.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  </Button>
                </div>
                <div className="text-xs text-muted-foreground mb-2 flex flex-wrap items-center gap-2">
                  <span className="bg-primary/10 text-primary text-[10px] px-2 py-0.5 rounded-full">{p.className}</span>
                  <span className="bg-primary/10 text-primary text-[10px] px-2 py-0.5 rounded-full">{p.subjectName}</span>
                  {p.planDate && (
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Calendar className="w-3 h-3" /> {p.planDate}
                    </span>
                  )}
                </div>
                {p.content && <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap mt-2">{p.content}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
