import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { HomeworkClient } from "./homework-client";
import { ExportHomeworkButton } from "./export-button";

export const dynamic = "force-dynamic";

export default async function HomeworkPage() {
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
    prisma.homework.findMany({ where: { schoolId }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);

  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Homework Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Assign and track homework by class and subject.</p>
        </div>
        <ExportHomeworkButton rows={items.map((i) => ({ title: i.title, className: i.className, subjectName: i.subjectName, dueDate: i.dueDate, description: i.description }))} />
      </div>
      <HomeworkClient
        classes={classes}
        subjects={subjects}
        items={items.map((i) => ({
          id: i.id,
          title: i.title,
          description: i.description,
          className: i.classId ? classMap.get(i.classId) || "—" : "—",
          subjectName: i.subjectId ? subjectMap.get(i.subjectId) || "—" : "—",
          dueDate: i.dueDate ? i.dueDate.toISOString().slice(0, 10) : null,
        }))}
      />
    </div>
  );
}