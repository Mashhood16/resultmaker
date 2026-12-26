import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { LessonPlansClient } from "./lesson-plans-client";
import { ExportLessonPlansButton } from "./export-button";

export const dynamic = "force-dynamic";

export default async function LessonPlansPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin") {
    redirect("/dashboard");
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) redirect("/dashboard");

  const [classes, subjects, plans] = await Promise.all([
    prisma.class.findMany({
      where: { schoolId, ...(session.user.role === "teacher" ? { id: { in: session.user.classIds || [] } } : {}) },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.subject.findMany({ where: { schoolId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.lessonPlan.findMany({ where: { schoolId }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);

  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const displayItems = plans.map((p) => {
    let parsed: any = null;
    try { parsed = p.data ? JSON.parse(p.data) : null; } catch {}
    return {
      id: p.id,
      title: p.title,
      content: p.content,
      className: p.classId ? classMap.get(p.classId) || "—" : "—",
      subjectName: p.subjectId ? subjectMap.get(p.subjectId) || "—" : "—",
      planDate: p.planDate ? p.planDate.toISOString().slice(0, 10) : null,
      status: p.status,
      visibility: p.visibility,
      durationMinutes: p.durationMinutes,
      data: parsed,
    };
  });

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Lesson Plans</h1>
          <p className="text-muted-foreground text-sm mt-1">Plan lessons by class and subject.</p>
        </div>
        <ExportLessonPlansButton rows={displayItems} />
      </div>
      <LessonPlansClient
        classes={classes}
        subjects={subjects}
        plans={displayItems}
      />
    </div>
  );
}