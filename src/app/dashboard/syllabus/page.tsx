import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { SyllabusClient } from "./syllabus-client";
import { ExportSyllabusButton } from "./export-button";

export const dynamic = "force-dynamic";

export default async function SyllabusPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin") {
    redirect("/dashboard");
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) redirect("/dashboard");

  const [classes, subjects, items] = await Promise.all([
    prisma.class.findMany({
      where: { schoolId, ...(session.user.role === "teacher" ? { id: { in: session.user.classIds || [] } } : {}) },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.subject.findMany({ where: { schoolId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.syllabus.findMany({ where: { schoolId }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);

  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const displayItems = items.map((i) => ({
    id: i.id,
    title: i.title,
    content: i.content,
    chapters: (i as any).chapters || null,
    session: (i as any).session || null,
    status: (i as any).status || "published",
    fileUrl: (i as any).fileUrl || null,
    fileName: (i as any).fileName || null,
    fileType: (i as any).fileType || null,
    className: i.classId ? classMap.get(i.classId) || "—" : "All classes",
    subjectName: i.subjectId ? subjectMap.get(i.subjectId) || "—" : "General",
  }));

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Syllabus Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage syllabus and chapters by class and subject.</p>
        </div>
        <ExportSyllabusButton rows={displayItems} />
      </div>
      <SyllabusClient
        classes={classes}
        subjects={subjects}
        items={displayItems}
      />
    </div>
  );
}