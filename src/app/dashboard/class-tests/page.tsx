import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { ClassTestsClient } from "./class-tests-client";

export const dynamic = "force-dynamic";

export default async function ClassTestsPage() {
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
    prisma.classTest.findMany({ where: { schoolId }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);

  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const displayItems = items.map((i) => ({
    id: i.id,
    title: i.title,
    className: i.classId ? classMap.get(i.classId) || "—" : "All classes",
    subjectName: i.subjectId ? subjectMap.get(i.subjectId) || "—" : "General",
    testDate: i.testDate ? i.testDate.toISOString() : null,
    syllabus: i.syllabus,
  }));

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Class Tests</h1>
        <p className="text-muted-foreground text-sm mt-1">Schedule in-class tests and their syllabus by class.</p>
      </div>
      <ClassTestsClient classes={classes} subjects={subjects} items={displayItems} />
    </div>
  );
}
