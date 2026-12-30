"use client";

import { useState, useTransition } from "react";
import { addSyllabusAction, deleteSyllabusAction } from "./actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, Trash2, FileText, Plus, X, UploadCloud } from "lucide-react";
import { EmptyState } from "@/components/empty-state";

type Chapter = { id: string; title: string; marks: string; hours: string; status: string };

type Item = {
  id: string;
  title: string;
  content: string | null;
  className: string;
  subjectName: string;
  chapters?: string | null;
  session?: string | null;
  status?: string | null;
  fileUrl?: string | null;
  fileName?: string | null;
  fileType?: string | null;
};

export function SyllabusClient({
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
  const [content, setContent] = useState("");
  const [session, setSession] = useState("");
  const [status, setStatus] = useState("published");
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  function resetForm() {
    setTitle("");
    setClassId("");
    setSubjectId("");
    setContent("");
    setSession("");
    setStatus("published");
    setChapters([]);
    setFile(null);
    const fileInput = document.getElementById("syllabus-file") as HTMLInputElement | null;
    if (fileInput) fileInput.value = "";
  }

  function addChapter() {
    setChapters((prev) => [...prev, { id: crypto.randomUUID(), title: "", marks: "", hours: "", status: "pending" }]);
  }

  function updateChapter(id: string, field: keyof Chapter, value: string) {
    setChapters((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));
  }

  function removeChapter(id: string) {
    setChapters((prev) => prev.filter((c) => c.id !== id));
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Title is required.");
      return;
    }
    if (!classId) {
      toast.error("Class is required.");
      return;
    }

    setIsUploading(true);
    const toastId = toast.loading("Saving syllabus...");

    try {
      let fileUrl = "";
      let fileName = "";
      let fileType = "";

      if (file) {
        toast.loading("Uploading file...", { id: toastId });
        const signRes = await fetch("/api/cloudinary-sign");
        const signData = await signRes.json();
        if (!signRes.ok) throw new Error(signData.error || "Failed to get upload signature");

        const formData = new FormData();
        formData.append("file", file);
        formData.append("api_key", signData.apiKey);
        formData.append("timestamp", signData.timestamp);
        formData.append("signature", signData.signature);
        formData.append("folder", signData.folder);

        const cloudinaryRes = await fetch(
          `https://api.cloudinary.com/v1_1/${signData.cloudName}/auto/upload`,
          { method: "POST", body: formData }
        );
        const cloudinaryData = await cloudinaryRes.json();
        if (!cloudinaryRes.ok) throw new Error(cloudinaryData.error?.message || "Failed to upload file");

        fileUrl = cloudinaryData.secure_url;
        fileName = file.name;
        fileType = file.type || "application/octet-stream";
      }

      const fd = new FormData();
      fd.set("title", title.trim());
      fd.set("classId", classId === "all-classes" ? "" : classId);
      fd.set("subjectId", subjectId === "all-subjects" ? "" : subjectId);
      fd.set("content", content.trim());
      fd.set("session", session.trim());
      fd.set("status", status);
      const chaptersJson = JSON.stringify(
        chapters
          .filter((c) => c.title.trim())
          .map(({ title, marks, hours, status }) => ({ title: title.trim(), marks: marks.trim() || null, hours: hours.trim() || null, status }))
      );
      fd.set("chapters", chaptersJson);
      if (fileUrl) {
        fd.set("fileUrl", fileUrl);
        fd.set("fileName", fileName);
        fd.set("fileType", fileType);
      }

      startTransition(async () => {
        const res = await addSyllabusAction(fd);
        setIsUploading(false);
        if (res.success) {
          toast.success(res.message || "Syllabus added.", { id: toastId });
          resetForm();
        } else {
          toast.error(res.error || "Failed to add.", { id: toastId });
        }
      });
    } catch (err: any) {
      setIsUploading(false);
      toast.error(err.message || "Failed to add.", { id: toastId });
    }
  }

  function handleDelete(id: string) {
    if (!confirm("Delete this syllabus entry?")) return;
    setDeleting(id);
    const fd = new FormData();
    fd.set("id", id);
    startTransition(async () => {
      const res = await deleteSyllabusAction(fd);
      setDeleting(null);
      if (res && !res.success) toast.error(res.error || "Failed to delete.");
      else toast.success("Deleted.");
    });
  }

  return (
    <div className="space-y-8">
      <Card className="bg-card border-border shadow-2xl overflow-hidden relative">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-400" />
            Add Syllabus
          </CardTitle>
          <CardDescription>Create a new syllabus entry for a class.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="space-y-6">
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Grade 10 Mathematics Syllabus"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Class *</Label>
                <Select value={classId} onValueChange={(v) => setClassId(v ?? "")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a class">
                      {classId === "all-classes"
                        ? "All classes"
                        : classId
                        ? (classes.find((c) => c.id === classId)?.name || "Select a class")
                        : "Select a class"}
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
                <Select value={subjectId} onValueChange={(v) => setSubjectId(v ?? "")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a subject">
                      {subjectId === "all-subjects"
                        ? "All subjects"
                        : subjectId
                        ? (subjects.find((s) => s.id === subjectId)?.name || "Select a subject")
                        : "Select a subject"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all-subjects">General (All subjects)</SelectItem>
                    {subjects.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Academic Year / Term</Label>
                <Input
                  value={session}
                  onChange={(e) => setSession(e.target.value)}
                  placeholder="e.g. 2026-2027 or Term 1"
                />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v ?? "published")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Published">
                      {status === "draft" ? "Draft" : status === "archived" ? "Archived" : "Published"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Syllabus Content / Chapters</Label>
              <Textarea
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Chapters, topics, and coverage details..."
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Structured Chapters</Label>
                <Button type="button" variant="outline" size="sm" onClick={addChapter} className="text-foreground">
                  <Plus className="w-4 h-4 mr-1" /> Add Chapter
                </Button>
              </div>
              {chapters.length === 0 ? (
                <p className="text-xs text-muted-foreground">No chapters added. Use &quot;+ Add Chapter&quot; to track chapters, marks, hours, and status.</p>
              ) : (
                <div className="space-y-3">
                  {chapters.map((ch) => (
                    <div key={ch.id} className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end border border-border rounded-xl p-3">
                      <div className="md:col-span-2 space-y-1">
                        <Label className="text-xs">Chapter Title</Label>
                        <Input value={ch.title} onChange={(e) => updateChapter(ch.id, "title", e.target.value)} placeholder="Chapter name" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Marks/Weightage</Label>
                        <Input value={ch.marks} onChange={(e) => updateChapter(ch.id, "marks", e.target.value)} placeholder="e.g. 20" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Est. Hours</Label>
                        <Input value={ch.hours} onChange={(e) => updateChapter(ch.id, "hours", e.target.value)} placeholder="e.g. 4" />
                      </div>
                      <div className="flex items-center gap-2">
                        <Select value={ch.status} onValueChange={(v) => updateChapter(ch.id, "status", v ?? "pending")}>
                          <SelectTrigger>
                            <SelectValue placeholder="Status">
                              {ch.status === "completed" ? "Completed" : "Pending"}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button type="button" variant="ghost" size="icon" onClick={() => removeChapter(ch.id)} className="text-rose-400">
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>File Upload (PDF / DOCX)</Label>
              <Input
                id="syllabus-file"
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              {file && <p className="text-xs text-muted-foreground">{file.name}</p>}
            </div>

            <div className="flex gap-3">
              <Button type="submit" disabled={isPending || isUploading} className="flex-1 text-white">
                {isPending || isUploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin text-white" /> : <FileText className="w-4 h-4 mr-2 text-white" />}
                Add Syllabus
              </Button>
              <Button type="button" variant="outline" onClick={resetForm} className="text-foreground">
                Clear
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {items.length === 0 ? (
        <EmptyState icon={FileText} title="No syllabus entries yet" description="Add a syllabus above to get started." />
      ) : (
        <div className="space-y-3">
          {items.map((i) => (
            <Card key={i.id} className="bg-card/70 border-border">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="font-semibold text-foreground flex items-center gap-2">
                    <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
                    {i.title}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(i.id)}
                    disabled={deleting === i.id}
                    className="text-rose-400 hover:text-rose-300 h-8 px-2"
                  >
                    {deleting === i.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  </Button>
                </div>
                <div className="text-xs text-muted-foreground mb-2 flex flex-wrap items-center gap-2">
                  <span className="bg-primary/10 text-primary text-[10px] px-2 py-0.5 rounded-full">{i.className}</span>
                  <span className="bg-primary/10 text-primary text-[10px] px-2 py-0.5 rounded-full">{i.subjectName}</span>
                  {i.session && <span className="bg-primary/10 text-primary text-[10px] px-2 py-0.5 rounded-full">{i.session}</span>}
                  {i.status && <span className="bg-muted text-muted-foreground text-[10px] px-2 py-0.5 rounded-full">{i.status}</span>}
                </div>
                {i.chapters && (
                  <div className="mb-2">
                    {(() => {
                      try {
                        const chs = JSON.parse(i.chapters);
                        if (!Array.isArray(chs) || chs.length === 0) return null;
                        return (
                          <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
                            {chs.map((c: any, idx: number) => (
                              <li key={idx}>
                                {c.title}
                                {c.marks ? ` — ${c.marks} marks` : ""}
                                {c.hours ? ` (${c.hours} hrs)` : ""}
                                {c.status ? ` [${c.status}]` : ""}
                              </li>
                            ))}
                          </ul>
                        );
                      } catch {
                        return null;
                      }
                    })()}
                  </div>
                )}
                {i.content && <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap mt-2">{i.content}</p>}
                {i.fileUrl && (
                  <div className="mt-2">
                    <a href={i.fileUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-500 hover:underline inline-flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" /> {i.fileName || "Attached file"}
                    </a>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
