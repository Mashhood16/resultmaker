"use client";

import { useState, useTransition, useEffect, useRef, useCallback } from "react";
import { addLessonPlanAction, deleteLessonPlanAction, duplicateLessonPlanAction } from "./actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import {
  Loader2, Trash2, BookOpen, Calendar, Plus, X, Printer, Copy, ChevronUp, ChevronDown,
  Clock, Tag, ListChecks, Paperclip, Beaker,
} from "lucide-react";
import { EmptyState } from "@/components/empty-state";

type Plan = {
  id: string;
  title: string;
  content: string | null;
  className: string;
  subjectName: string;
  planDate: string | null;
  status: string;
  visibility: string;
  durationMinutes: number | null;
  data: any;
};

const COMMON_MATERIALS = ["Whiteboard", "Textbook", "Projector", "Printed Worksheet", "Lab Apparatus"];
const BLOOMS = ["Identify", "Explain", "Compare", "Apply", "Analyze", "Evaluate", "Create"];
const STAGES = ["Warm-up / Hook", "Direct Instruction", "Guided Practice / Activity", "Independent Practice", "Recap / Exit Check", "Closure"];
const TEMPLATES: Record<string, { phases: { stage: string; minutes: number; teacherAction: string; studentAction: string }[] }> = {
  "Standard Lecture": { phases: [
    { stage: "Warm-up / Hook", minutes: 5, teacherAction: "", studentAction: "" },
    { stage: "Direct Instruction", minutes: 15, teacherAction: "", studentAction: "" },
    { stage: "Guided Practice / Activity", minutes: 10, teacherAction: "", studentAction: "" },
    { stage: "Recap / Exit Check", minutes: 5, teacherAction: "", studentAction: "" },
  ]},
  "Science Practical / Lab": { phases: [
    { stage: "Warm-up / Hook", minutes: 5, teacherAction: "", studentAction: "" },
    { stage: "Direct Instruction", minutes: 10, teacherAction: "", studentAction: "" },
    { stage: "Guided Practice / Activity", minutes: 15, teacherAction: "", studentAction: "" },
    { stage: "Recap / Exit Check", minutes: 5, teacherAction: "", studentAction: "" },
  ]},
  "Reading Comprehension": { phases: [
    { stage: "Warm-up / Hook", minutes: 5, teacherAction: "", studentAction: "" },
    { stage: "Direct Instruction", minutes: 10, teacherAction: "", studentAction: "" },
    { stage: "Guided Practice / Activity", minutes: 10, teacherAction: "", studentAction: "" },
    { stage: "Recap / Exit Check", minutes: 5, teacherAction: "", studentAction: "" },
  ]},
  "Revision & Test": { phases: [
    { stage: "Warm-up / Hook", minutes: 5, teacherAction: "", studentAction: "" },
    { stage: "Direct Instruction", minutes: 15, teacherAction: "", studentAction: "" },
    { stage: "Independent Practice", minutes: 10, teacherAction: "", studentAction: "" },
    { stage: "Recap / Exit Check", minutes: 5, teacherAction: "", studentAction: "" },
  ]},
};

function uid() { return Math.random().toString(36).slice(2, 9); }

export function LessonPlansClient({ classes, subjects, plans }: {
  classes: { id: string; name: string }[];
  subjects: { id: string; name: string }[];
  plans: Plan[];
}) {
  const [isPending, startTransition] = useTransition();
  const [deleting, setDeleting] = useState<string | null>(null);
  const [duplicating, setDuplicating] = useState<string | null>(null);

  // core
  const [title, setTitle] = useState("");
  const [planDate, setPlanDate] = useState("");
  const [classId, setClassId] = useState("all-classes");
  const [subjectId, setSubjectId] = useState("all-subjects");
  const [status, setStatus] = useState("draft");
  const [visibility, setVisibility] = useState("private");
  const [duration, setDuration] = useState(40);
  const [content, setContent] = useState("");

  // metadata
  const [unit, setUnit] = useState("");
  const [pageRange, setPageRange] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  // objectives
  const [objectives, setObjectives] = useState<{ code: string; text: string; bloom: string }[]>([]);
  const [objCode, setObjCode] = useState("");
  const [objText, setObjText] = useState("");
  const [objBloom, setObjBloom] = useState("");
  const [priorKnowledge, setPriorKnowledge] = useState("");
  const [vocabulary, setVocabulary] = useState<string[]>([]);
  const [vocabInput, setVocabInput] = useState("");

  // materials
  const [materials, setMaterials] = useState<string[]>([]);
  const [customMaterial, setCustomMaterial] = useState("");
  const [attachments, setAttachments] = useState<{ label: string; url: string }[]>([]);
  const [attachLabel, setAttachLabel] = useState("");
  const [attachUrl, setAttachUrl] = useState("");

  // phases
  const [phases, setPhases] = useState<{ id: string; stage: string; minutes: number; teacherAction: string; studentAction: string; boardWork: string; showStudent: boolean }[]>([]);
  const [phaseStage, setPhaseStage] = useState(STAGES[0]);
  const [phaseMinutes, setPhaseMinutes] = useState(5);
  const [phaseTeacher, setPhaseTeacher] = useState("");
  const [phaseStudent, setPhaseStudent] = useState("");
  const [phaseBoard, setPhaseBoard] = useState("");
  const [phaseShowStudent, setPhaseShowStudent] = useState(false);

  // assessment / homework
  const [assessment, setAssessment] = useState("");
  const [homework, setHomework] = useState("");
  const [homeworkDueOffset, setHomeworkDueOffset] = useState("");

  // differentiation / reflection
  const [showDiff, setShowDiff] = useState(false);
  const [diffSupport, setDiffSupport] = useState("");
  const [diffExtension, setDiffExtension] = useState("");
  const [showReflection, setShowReflection] = useState(false);
  const [reflectionWorked, setReflectionWorked] = useState("");
  const [reflectionPacing, setReflectionPacing] = useState("");
  const [reflectionAdjustments, setReflectionAdjustments] = useState("");

  // template
  const [template, setTemplate] = useState("");
  const [formMode, setFormMode] = useState<"compact" | "detailed">("detailed");

  // auto-save
  const [lastAutoSave, setLastAutoSave] = useState<string | null>(null);
  const autoSaveTimer = useRef<any>(null);

  const DRAFT_KEY = "lessonplan-draft-v1";

  // restore
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && !title) {
          setTitle(d.title || "");
          setPlanDate(d.planDate || "");
          setClassId(d.classId || "all-classes");
          setSubjectId(d.subjectId || "all-subjects");
          setStatus(d.status || "draft");
          setVisibility(d.visibility || "private");
          setDuration(d.duration || 40);
          setContent(d.content || "");
          setUnit(d.unit || "");
          setPageRange(d.pageRange || "");
          setTags(d.tags || []);
          setObjectives(d.objectives || []);
          setPriorKnowledge(d.priorKnowledge || "");
          setVocabulary(d.vocabulary || []);
          setMaterials(d.materials || []);
          setAttachments(d.attachments || []);
          setPhases(d.phases || []);
          setAssessment(d.assessment || "");
          setHomework(d.homework || "");
          setHomeworkDueOffset(d.homeworkDueOffset || "");
          setDiffSupport(d.diffSupport || "");
          setDiffExtension(d.diffExtension || "");
          setReflectionWorked(d.reflectionWorked || "");
          setReflectionPacing(d.reflectionPacing || "");
          setReflectionAdjustments(d.reflectionAdjustments || "");
          setLastAutoSave("Restored draft");
        }
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const collectDraft = useCallback(() => ({
    title, planDate, classId, subjectId, status, visibility, duration, content,
    unit, pageRange, tags, objectives, priorKnowledge, vocabulary, materials, attachments, phases,
    assessment, homework, homeworkDueOffset, diffSupport, diffExtension,
    reflectionWorked, reflectionPacing, reflectionAdjustments,
  }), [title, planDate, classId, subjectId, status, visibility, duration, content, unit, pageRange, tags, objectives, priorKnowledge, vocabulary, materials, attachments, phases, assessment, homework, homeworkDueOffset, diffSupport, diffExtension, reflectionWorked, reflectionPacing, reflectionAdjustments]);

  // auto-save debounce
  useEffect(() => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      if (title.trim()) {
        try {
          localStorage.setItem(DRAFT_KEY, JSON.stringify(collectDraft()));
          setLastAutoSave(new Date().toLocaleTimeString());
        } catch {}
      }
    }, 2000);
    return () => { if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current); };
  }, [collectDraft, title]);

  // beforeunload
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (title.trim()) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [title]);

  const allocated = phases.reduce((s, p) => s + (Number(p.minutes) || 0), 0);
  const overBudget = duration > 0 && allocated > duration;
  const timeColor = overBudget ? "text-rose-400" : (duration > 0 && allocated === duration ? "text-emerald-400" : "text-muted-foreground");

  function resetForm() {
    setTitle(""); setPlanDate(""); setClassId("all-classes"); setSubjectId("all-subjects");
    setStatus("draft"); setVisibility("private"); setDuration(40); setContent("");
    setUnit(""); setPageRange(""); setTags([]); setTagInput("");
    setObjectives([]); setObjCode(""); setObjText(""); setObjBloom("");
    setPriorKnowledge(""); setVocabulary([]); setVocabInput("");
    setMaterials([]); setCustomMaterial(""); setAttachments([]); setAttachLabel(""); setAttachUrl("");
    setPhases([]); setPhaseStage(STAGES[0]); setPhaseMinutes(5); setPhaseTeacher(""); setPhaseStudent(""); setPhaseBoard(""); setPhaseShowStudent(false);
    setAssessment(""); setHomework(""); setHomeworkDueOffset("");
    setShowDiff(false); setDiffSupport(""); setDiffExtension("");
    setShowReflection(false); setReflectionWorked(""); setReflectionPacing(""); setReflectionAdjustments("");
    setTemplate("");
    try { localStorage.removeItem(DRAFT_KEY); } catch {}
    setLastAutoSave(null);
  }

  function addChip(list: string[], setList: (v: string[]) => void, value: string, setValue: (v: string) => void) {
    const v = value.trim();
    if (v && !list.includes(v)) setList([...list, v]);
    setValue("");
  }

  function addObjective() {
    if (!objText.trim()) { toast.error("Objective text is required."); return; }
    setObjectives([...objectives, { code: objCode.trim(), text: objText.trim(), bloom: objBloom }]);
    setObjCode(""); setObjText(""); setObjBloom("");
  }

  function addPhase() {
    if (!phaseTeacher.trim() && !phaseStudent.trim()) {
      // allow empty? require at least something
    }
    setPhases([...phases, { id: uid(), stage: phaseStage, minutes: phaseMinutes, teacherAction: phaseTeacher.trim(), studentAction: phaseStudent.trim(), boardWork: phaseBoard.trim(), showStudent: phaseShowStudent }]);
    setPhaseTeacher(""); setPhaseStudent(""); setPhaseBoard(""); setPhaseMinutes(5);
  }

  function movePhase(idx: number, dir: -1 | 1) {
    const ni = idx + dir;
    if (ni < 0 || ni >= phases.length) return;
    const next = [...phases];
    [next[idx], next[ni]] = [next[ni], next[idx]];
    setPhases(next);
  }

  function applyTemplate(name: string) {
    setTemplate(name);
    const t = TEMPLATES[name];
    if (!t) return;
    setPhases(t.phases.map((p) => ({ id: uid(), stage: p.stage, minutes: p.minutes, teacherAction: p.teacherAction, studentAction: p.studentAction, boardWork: "", showStudent: false })));
  }

  function toggleMaterial(m: string) {
    setMaterials((prev) => prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]);
  }

  function addCustomMaterial() {
    const v = customMaterial.trim();
    if (v && !materials.includes(v)) setMaterials([...materials, v]);
    setCustomMaterial("");
  }

  function addAttachment() {
    if (!attachUrl.trim()) { toast.error("URL is required."); return; }
    setAttachments([...attachments, { label: attachLabel.trim() || attachUrl.trim(), url: attachUrl.trim() }]);
    setAttachLabel(""); setAttachUrl("");
  }

  function submitWith(targetStatus: string) {
    if (!title.trim()) { toast.error("Title is required."); return; }
    if (targetStatus !== "draft") {
      if (classId === "all-classes") { toast.error("Class is required to publish."); return; }
      if (subjectId === "all-subjects") { toast.error("Subject is required to publish."); return; }
      if (!duration || duration <= 0) { toast.error("Duration is required to publish."); return; }
      if (objectives.length === 0) { toast.error("At least one learning objective is required to publish."); return; }
      if (phases.length === 0) { toast.error("At least one lesson phase is required to publish."); return; }
    }

    const dataObj = {
      status: targetStatus,
      visibility,
      unit: unit.trim() || null,
      pageRange: pageRange.trim() || null,
      durationMinutes: duration,
      scheduledDate: planDate || null,
      tags,
      objectives,
      priorKnowledge: priorKnowledge.trim() || null,
      vocabulary,
      materials,
      attachments,
      phases,
      assessment: assessment.trim() || null,
      homework: homework.trim() || null,
      homeworkDueOffset: homeworkDueOffset.trim() || null,
      differentiation: { support: diffSupport.trim() || null, extension: diffExtension.trim() || null },
      reflection: targetStatus === "taught" ? { worked: reflectionWorked.trim() || null, pacing: reflectionPacing || null, adjustments: reflectionAdjustments.trim() || null } : null,
      notes: content.trim() || null,
    };

    const fd = new FormData();
    fd.set("title", title.trim());
    fd.set("status", targetStatus);
    fd.set("visibility", visibility);
    fd.set("planDate", planDate);
    fd.set("classId", classId === "all-classes" ? "" : classId);
    fd.set("subjectId", subjectId === "all-subjects" ? "" : subjectId);
    fd.set("content", content.trim());
    fd.set("durationMinutes", String(duration));
    fd.set("data", JSON.stringify(dataObj));

    startTransition(async () => {
      const res = await addLessonPlanAction(fd);
      if (res.success) {
        toast.success(res.message || "Saved.");
        resetForm();
      } else {
        toast.error(res.error || "Failed to save.");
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

  function handleDuplicate(id: string) {
    setDuplicating(id);
    const fd = new FormData();
    fd.set("id", id);
    startTransition(async () => {
      const res = await duplicateLessonPlanAction(fd);
      setDuplicating(null);
      if (res && !res.success) toast.error(res.error || "Failed to duplicate.");
      else toast.success(res.message || "Duplicated.");
    });
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div className="space-y-8">
      <style>{`
        .print-only { display: none; }
        @media print {
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          body { background: white; color: black; }
        }
      `}</style>

      {/* Sticky action header */}
      <div className="no-print sticky top-0 z-20 -mx-2 px-2 py-2 bg-background/80 backdrop-blur border-b border-border flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> <span className={timeColor}>{allocated} / {duration || 0} min allocated</span></span>
          {lastAutoSave && <span>Auto-saved {lastAutoSave}</span>}
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handlePrint}><Printer className="w-4 h-4 mr-1" /> Preview / Print</Button>
          <Button type="button" variant="outline" size="sm" disabled={isPending} onClick={() => submitWith("draft")}>
            {isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : null} Save Draft
          </Button>
          <Button type="button" size="sm" disabled={isPending} onClick={() => submitWith("ready")}>
            {isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <BookOpen className="w-4 h-4 mr-1" />} Mark Ready
          </Button>
        </div>
      </div>

      <Card className="bg-card border-border shadow-2xl overflow-hidden relative no-print">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 to-blue-500" />
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" /> Add Lesson Plan
          </CardTitle>
          <CardDescription>Plan a lesson by class and subject. Save as draft anytime.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => { e.preventDefault(); submitWith(status); }} className="space-y-8">
            <Tabs value={formMode} onValueChange={(v) => setFormMode((v as "compact" | "detailed") ?? "detailed")} className="w-full flex-col">
              <TabsList className="mb-2">
                <TabsTrigger value="detailed">Detailed</TabsTrigger>
                <TabsTrigger value="compact">Compact</TabsTrigger>
              </TabsList>
              <TabsContent value="detailed" className="space-y-8">

            {/* A. Core Metadata */}
            <section className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground border-b border-border pb-1">A. Core Metadata</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2 md:col-span-2">
                  <Label>Lesson Title / Topic *</Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. States of Matter & Particle Model" required />
                </div>
                <div className="space-y-2">
                  <Label>Total Duration (min) *</Label>
                  <div className="flex items-center gap-2">
                    <Input type="number" min={1} value={duration} onChange={(e) => setDuration(Number(e.target.value) || 0)} />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[35, 40, 45, 60].map((d) => (
                      <button type="button" key={d} onClick={() => setDuration(d)} className={`text-xs px-2 py-0.5 rounded-full border ${duration === d ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:bg-accent"}`}>{d}</button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Grade / Class & Section *</Label>
                  <Select value={classId} onValueChange={(v) => setClassId(v ?? "all-classes")}>
                    <SelectTrigger><SelectValue>{classId === "all-classes" ? "All classes" : (classes.find((c) => c.id === classId)?.name || "All classes")}</SelectValue></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all-classes">All classes</SelectItem>
                      {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Subject *</Label>
                  <Select value={subjectId} onValueChange={(v) => setSubjectId(v ?? "all-subjects")}>
                    <SelectTrigger><SelectValue>{subjectId === "all-subjects" ? "All subjects" : (subjects.find((s) => s.id === subjectId)?.name || "All subjects")}</SelectValue></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all-subjects">All subjects</SelectItem>
                      {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Scheduled Date / Week</Label>
                  <Input type="date" value={planDate} onChange={(e) => setPlanDate(e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Unit / Chapter</Label>
                  <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="e.g. Ch. 4: States of Matter" />
                </div>
                <div className="space-y-2">
                  <Label>Pages</Label>
                  <Input value={pageRange} onChange={(e) => setPageRange(e.target.value)} placeholder="e.g. pp. 42-45" />
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={status} onValueChange={(v) => setStatus(v ?? "draft")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="ready">Ready</SelectItem>
                      <SelectItem value="taught">Taught</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Visibility</Label>
                  <Select value={visibility} onValueChange={(v) => setVisibility(v ?? "private")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="private">Private</SelectItem>
                      <SelectItem value="shared">Shared</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Tags</Label>
                  <div className="flex gap-2">
                    <Input value={tagInput} onChange={(e) => setTagInput(e.target.value)} placeholder="Add tag" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addChip(tags, setTags, tagInput, setTagInput); } }} />
                    <Button type="button" variant="outline" size="sm" onClick={() => addChip(tags, setTags, tagInput, setTagInput)}><Plus className="w-4 h-4" /></Button>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {tags.map((t) => (
                      <span key={t} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full flex items-center gap-1">
                        {t} <button type="button" onClick={() => setTags(tags.filter((x) => x !== t))}><X className="w-3 h-3" /></button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* B. Objectives & Prerequisites */}
            <section className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground border-b border-border pb-1">B. Learning Objectives & Prerequisites</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <Input value={objCode} onChange={(e) => setObjCode(e.target.value)} placeholder="Code (e.g. SLO-8.4.1)" />
                <Input value={objText} onChange={(e) => setObjText(e.target.value)} placeholder="Objective text" />
                <div className="flex gap-2">
                  <Select value={objBloom} onValueChange={(v) => setObjBloom(v ?? "")}>
                    <SelectTrigger><SelectValue placeholder="Bloom verb" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">None</SelectItem>
                      {BLOOMS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Button type="button" variant="outline" size="sm" onClick={addObjective}><Plus className="w-4 h-4" /></Button>
                </div>
              </div>
              {objectives.length > 0 && (
                <ul className="space-y-1">
                  {objectives.map((o, i) => (
                    <li key={i} className="text-sm flex items-start justify-between gap-2 bg-muted/40 rounded px-2 py-1">
                      <span>
                        {o.code && <span className="font-mono text-xs text-primary mr-2">{o.code}</span>}
                        {o.text}
                        {o.bloom && <span className="ml-2 text-xs text-muted-foreground">({o.bloom})</span>}
                      </span>
                      <button type="button" onClick={() => setObjectives(objectives.filter((_, j) => j !== i))} className="text-rose-400"><X className="w-3 h-3" /></button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="space-y-2">
                <Label>Prior Knowledge</Label>
                <Textarea rows={2} value={priorKnowledge} onChange={(e) => setPriorKnowledge(e.target.value)} placeholder="What students should already know..." />
              </div>
              <div className="space-y-2">
                <Label>Key Vocabulary</Label>
                <div className="flex gap-2">
                  <Input value={vocabInput} onChange={(e) => setVocabInput(e.target.value)} placeholder="Add term" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addChip(vocabulary, setVocabulary, vocabInput, setVocabInput); } }} />
                  <Button type="button" variant="outline" size="sm" onClick={() => addChip(vocabulary, setVocabulary, vocabInput, setVocabInput)}><Plus className="w-4 h-4" /></Button>
                </div>
                <div className="flex flex-wrap gap-1 mt-1">
                  {vocabulary.map((v) => (
                    <span key={v} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full flex items-center gap-1">
                      {v} <button type="button" onClick={() => setVocabulary(vocabulary.filter((x) => x !== v))}><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
              </div>
            </section>

            {/* C. Materials & Resources */}
            <section className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground border-b border-border pb-1">C. Materials & Resources</h3>
              <div className="flex flex-wrap gap-2">
                {COMMON_MATERIALS.map((m) => (
                  <label key={m} className="flex items-center gap-2 text-sm cursor-pointer">
                    <Checkbox checked={materials.includes(m)} onCheckedChange={() => toggleMaterial(m)} />
                    {m}
                  </label>
                ))}
              </div>
              <div className="flex gap-2">
                <Input value={customMaterial} onChange={(e) => setCustomMaterial(e.target.value)} placeholder="Add custom item" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustomMaterial(); } }} />
                <Button type="button" variant="outline" size="sm" onClick={addCustomMaterial}><Plus className="w-4 h-4" /></Button>
              </div>
              {materials.filter((m) => !COMMON_MATERIALS.includes(m)).length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {materials.filter((m) => !COMMON_MATERIALS.includes(m)).map((m) => (
                    <span key={m} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full flex items-center gap-1">
                      {m} <button type="button" onClick={() => setMaterials(materials.filter((x) => x !== m))}><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
              )}
              <div className="space-y-2">
                <Label>Attachments & Links</Label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <Input value={attachLabel} onChange={(e) => setAttachLabel(e.target.value)} placeholder="Label" />
                  <Input value={attachUrl} onChange={(e) => setAttachUrl(e.target.value)} placeholder="https://..." className="md:col-span-1" />
                  <Button type="button" variant="outline" size="sm" onClick={addAttachment}><Plus className="w-4 h-4 mr-1" /> Add</Button>
                </div>
                {attachments.length > 0 && (
                  <ul className="space-y-1">
                    {attachments.map((a, i) => (
                      <li key={i} className="text-xs flex items-center justify-between gap-2 bg-muted/40 rounded px-2 py-1">
                        <span className="truncate">{a.label} — {a.url}</span>
                        <button type="button" onClick={() => setAttachments(attachments.filter((_, j) => j !== i))} className="text-rose-400"><X className="w-3 h-3" /></button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {/* D. Timed Lesson Flow */}
            <section className="space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-1">
                <h3 className="text-sm font-semibold text-foreground">D. Timed Lesson Flow</h3>
                <Select value={template} onValueChange={(v) => { setTemplate(v ?? ""); if (v) applyTemplate(v); }}>
                  <SelectTrigger className="w-[200px] h-8 text-xs"><SelectValue placeholder="Start from template" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {Object.keys(TEMPLATES).map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                <Select value={phaseStage} onValueChange={(v) => setPhaseStage(v ?? STAGES[0])}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STAGES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
                <Input type="number" min={1} value={phaseMinutes} onChange={(e) => setPhaseMinutes(Number(e.target.value) || 0)} placeholder="Minutes" />
                <Input value={phaseTeacher} onChange={(e) => setPhaseTeacher(e.target.value)} placeholder="Teacher action" />
                <Button type="button" variant="outline" size="sm" onClick={addPhase}><Plus className="w-4 h-4 mr-1" /> Add Phase</Button>
              </div>
              <div className="space-y-2">
                <Input value={phaseStudent} onChange={(e) => setPhaseStudent(e.target.value)} placeholder="Student action (optional)" />
                <Input value={phaseBoard} onChange={(e) => setPhaseBoard(e.target.value)} placeholder="Board work / prompt questions (optional)" />
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Checkbox checked={phaseShowStudent} onCheckedChange={(v) => setPhaseShowStudent(!!v)} /> Show student action column for this phase
                </label>
              </div>

              {phases.length > 0 && (
                <div className="space-y-2">
                  {phases.map((p, i) => (
                    <Card key={p.id} className="bg-muted/30 border-border">
                      <CardContent className="p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-primary">{p.stage}</span>
                            <span className="text-xs text-muted-foreground">{p.minutes} min</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button type="button" onClick={() => movePhase(i, -1)} className="text-muted-foreground hover:text-foreground" disabled={i === 0}><ChevronUp className="w-4 h-4" /></button>
                            <button type="button" onClick={() => movePhase(i, 1)} className="text-muted-foreground hover:text-foreground" disabled={i === phases.length - 1}><ChevronDown className="w-4 h-4" /></button>
                            <button type="button" onClick={() => setPhases(phases.filter((_, j) => j !== i))} className="text-rose-400"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                        {p.teacherAction && <p className="text-xs text-foreground"><span className="text-muted-foreground">Teacher:</span> {p.teacherAction}</p>}
                        {p.studentAction && <p className="text-xs text-foreground"><span className="text-muted-foreground">Student:</span> {p.studentAction}</p>}
                        {p.boardWork && <p className="text-xs text-foreground"><span className="text-muted-foreground">Board:</span> {p.boardWork}</p>}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Formative Assessment / Recap Check</Label>
                  <Textarea rows={2} value={assessment} onChange={(e) => setAssessment(e.target.value)} placeholder="How you verify understanding..." />
                </div>
                <div className="space-y-2">
                  <Label>Homework / Follow-Up Assignment</Label>
                  <Textarea rows={2} value={homework} onChange={(e) => setHomework(e.target.value)} placeholder="Assignment details..." />
                  <Input value={homeworkDueOffset} onChange={(e) => setHomeworkDueOffset(e.target.value)} placeholder="Due-date offset (e.g. +1 day)" />
                </div>
              </div>
            </section>

            {/* E. Collapsible */}
            <section className="space-y-3">
              <details open={showDiff} onToggle={(e) => setShowDiff((e.target as HTMLDetailsElement).open)} className="border border-border rounded-lg p-3">
                <summary className="cursor-pointer text-sm font-semibold text-foreground">E. Differentiation (collapsed by default)</summary>
                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Support / Scaffolding</Label>
                    <Textarea rows={2} value={diffSupport} onChange={(e) => setDiffSupport(e.target.value)} placeholder="For struggling students..." />
                  </div>
                  <div className="space-y-2">
                    <Label>Extension / Challenge</Label>
                    <Textarea rows={2} value={diffExtension} onChange={(e) => setDiffExtension(e.target.value)} placeholder="For fast finishers..." />
                  </div>
                </div>
              </details>

              <details open={showReflection} onToggle={(e) => setShowReflection((e.target as HTMLDetailsElement).open)} className="border border-border rounded-lg p-3">
                <summary className="cursor-pointer text-sm font-semibold text-foreground">Post-Lesson Reflection (show once Taught)</summary>
                <div className="mt-3 space-y-3">
                  <div className="space-y-2">
                    <Label>What worked</Label>
                    <Textarea rows={2} value={reflectionWorked} onChange={(e) => setReflectionWorked(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Pacing note</Label>
                    <Select value={reflectionPacing} onValueChange={(v) => setReflectionPacing(v ?? "")}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">None</SelectItem>
                        <SelectItem value="early">Early</SelectItem>
                        <SelectItem value="on-time">On time</SelectItem>
                        <SelectItem value="ran-over">Ran over</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Adjustments for next time</Label>
                    <Textarea rows={2} value={reflectionAdjustments} onChange={(e) => setReflectionAdjustments(e.target.value)} />
                  </div>
                </div>
              </details>
            </section>

            {/* Notes */}
            <section className="space-y-2">
              <Label>Additional Notes</Label>
              <Textarea rows={4} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Freeform notes..." />
            </section>
            </TabsContent>

            <TabsContent value="compact" className="space-y-6">
              <section className="space-y-4">
                <h3 className="text-sm font-semibold text-foreground border-b border-border pb-1">Quick Lesson Plan</h3>
                <div className="space-y-2">
                  <Label>Lesson Title / Topic *</Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. States of Matter" required />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Grade / Class</Label>
                    <Select value={classId} onValueChange={(v) => setClassId(v ?? "all-classes")}>
                      <SelectTrigger><SelectValue>{classId === "all-classes" ? "All classes" : (classes.find((c) => c.id === classId)?.name || "All classes")}</SelectValue></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all-classes">All classes</SelectItem>
                        {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Subject</Label>
                    <Select value={subjectId} onValueChange={(v) => setSubjectId(v ?? "all-subjects")}>
                      <SelectTrigger><SelectValue>{subjectId === "all-subjects" ? "All subjects" : (subjects.find((s) => s.id === subjectId)?.name || "All subjects")}</SelectValue></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all-subjects">All subjects</SelectItem>
                        {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Scheduled Date</Label>
                    <Input type="date" value={planDate} onChange={(e) => setPlanDate(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Duration (min)</Label>
                    <Input type="number" min={1} value={duration} onChange={(e) => setDuration(Number(e.target.value) || 0)} />
                    <div className="flex flex-wrap gap-1">
                      {[35, 40, 45, 60].map((d) => (
                        <button type="button" key={d} onClick={() => setDuration(d)} className={`text-xs px-2 py-0.5 rounded-full border ${duration === d ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:bg-accent"}`}>{d}</button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select value={status} onValueChange={(v) => setStatus(v ?? "draft")}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="ready">Ready</SelectItem>
                        <SelectItem value="taught">Taught</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Lesson Notes</Label>
                  <Textarea rows={6} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Quick notes, key points, reminders..." />
                </div>
                <p className="text-xs text-muted-foreground">Switch to Detailed tab for objectives, phases, materials and more.</p>
              </section>
            </TabsContent>
            </Tabs>

            <div className="flex gap-2 no-print">
              <Button type="button" variant="outline" className="flex-1" disabled={isPending} onClick={() => submitWith("draft")}>
                {isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null} Save Draft
              </Button>
              <Button type="button" className="flex-1" disabled={isPending} onClick={() => submitWith("ready")}>
                {isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <BookOpen className="w-4 h-4 mr-2" />} Mark Ready
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Print view */}
      <div className="print-only space-y-4">
        <h1 className="text-2xl font-bold">{title || "Untitled Lesson"}</h1>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><strong>Class:</strong> {classId === "all-classes" ? "All classes" : (classes.find((c) => c.id === classId)?.name || "—")}</div>
          <div><strong>Subject:</strong> {subjectId === "all-subjects" ? "All subjects" : (subjects.find((s) => s.id === subjectId)?.name || "—")}</div>
          <div><strong>Duration:</strong> {duration} min</div>
          <div><strong>Status:</strong> {status}</div>
          <div><strong>Date:</strong> {planDate || "—"}</div>
          <div><strong>Unit:</strong> {unit || "—"}</div>
          <div><strong>Pages:</strong> {pageRange || "—"}</div>
          <div><strong>Visibility:</strong> {visibility}</div>
        </div>
        {tags.length > 0 && <p><strong>Tags:</strong> {tags.join(", ")}</p>}
        {objectives.length > 0 && (
          <div>
            <strong>Objectives:</strong>
            <ul className="list-disc ml-5">{objectives.map((o, i) => <li key={i}>{o.code ? o.code + " " : ""}{o.text} {o.bloom ? `(${o.bloom})` : ""}</li>)}</ul>
          </div>
        )}
        {priorKnowledge && <p><strong>Prior knowledge:</strong> {priorKnowledge}</p>}
        {vocabulary.length > 0 && <p><strong>Vocabulary:</strong> {vocabulary.join(", ")}</p>}
        {materials.length > 0 && <p><strong>Materials:</strong> {materials.join(", ")}</p>}
        {phases.length > 0 && (
          <table className="w-full text-sm border-collapse">
            <thead><tr><th className="border p-1">Stage</th><th className="border p-1">Min</th><th className="border p-1">Teacher</th><th className="border p-1">Student</th></tr></thead>
            <tbody>
              {phases.map((p) => (
                <tr key={p.id}><td className="border p-1">{p.stage}</td><td className="border p-1">{p.minutes}</td><td className="border p-1">{p.teacherAction}</td><td className="border p-1">{p.studentAction}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        {assessment && <p><strong>Assessment:</strong> {assessment}</p>}
        {homework && <p><strong>Homework:</strong> {homework} {homeworkDueOffset ? `(${homeworkDueOffset})` : ""}</p>}
        {(diffSupport || diffExtension) && (
          <div>
            <strong>Differentiation:</strong>
            {diffSupport && <p>Support: {diffSupport}</p>}
            {diffExtension && <p>Extension: {diffExtension}</p>}
          </div>
        )}
        {content && <p><strong>Notes:</strong> {content}</p>}
      </div>

      {/* List */}
      {plans.length === 0 ? (
        <EmptyState icon={BookOpen} title="No lesson plans yet" description="Add a lesson plan above to get started." />
      ) : (
        <div className="space-y-3 no-print">
          {plans.map((p) => {
            const d = p.data || {};
            const phaseCount = Array.isArray(d.phases) ? d.phases.length : 0;
            const objCount = Array.isArray(d.objectives) ? d.objectives.length : 0;
            return (
              <Card key={p.id} className="bg-card/70 border-border">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="font-semibold text-foreground flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-indigo-400 shrink-0" />
                      {p.title}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => handleDuplicate(p.id)} disabled={duplicating === p.id} className="text-muted-foreground hover:text-foreground h-8 px-2" title="Duplicate">
                        {duplicating === p.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Copy className="w-4 h-4" />}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(p.id)} disabled={deleting === p.id} className="text-rose-400 hover:text-rose-300 h-8 px-2">
                        {deleting === p.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground mb-2 flex flex-wrap items-center gap-2">
                    <span className="bg-primary/10 text-primary text-[10px] px-2 py-0.5 rounded-full">{p.className}</span>
                    <span className="bg-primary/10 text-primary text-[10px] px-2 py-0.5 rounded-full">{p.subjectName}</span>
                    {p.planDate && <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {p.planDate}</span>}
                    {p.durationMinutes ? <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {p.durationMinutes} min</span> : null}
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${p.status === "ready" ? "bg-emerald-500/10 text-emerald-400" : p.status === "taught" ? "bg-blue-500/10 text-blue-400" : "bg-muted text-muted-foreground"}`}>{p.status}</span>
                    {p.visibility === "shared" && <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400">shared</span>}
                  </div>
                  {phaseCount > 0 && <p className="text-xs text-muted-foreground mb-1">{phaseCount} phases · {objCount} objectives</p>}
                  {p.content && <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap mt-2 line-clamp-3">{p.content}</p>}
                  {Array.isArray(d.tags) && d.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {d.tags.map((t: string) => <span key={t} className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{t}</span>)}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
