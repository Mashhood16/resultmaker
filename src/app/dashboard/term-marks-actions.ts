"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath, revalidateTag } from "next/cache";

export async function getTermMarksStudents(classId: string) {
  const session = await auth();
  if (!session?.user) return { success: false, error: "Unauthorized" };
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) return { success: false, error: "Unauthorized" };

  const cls = await prisma.class.findUnique({ where: { id: classId }, select: { schoolId: true } });
  if (!cls || cls.schoolId !== schoolId) return { success: false, error: "Forbidden" };
  if (session.user.role === "teacher" && !(session.user.classIds || []).includes(classId)) {
    return { success: false, error: "Forbidden" };
  }

  const students = await prisma.student.findMany({ where: { classId }, orderBy: { rollNumber: "asc" } });
  students.sort((a, b) => (a.rollNumber || "").localeCompare(b.rollNumber || "", undefined, { numeric: true }));
  return { success: true, students };
}

export async function saveTermMarksAction(data: {
  classId: string;
  subjectName: string;
  totalMarks: number;
  terms: { studentId: string; first: number | null; second: number | null; final: number | null }[];
}) {
  const session = await auth();
  if (!session?.user) return { success: false, error: "Unauthorized" };
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) return { success: false, error: "Unauthorized" };

  try {
    const subjectRecord = await prisma.subject.upsert({
      where: { name_schoolId: { name: data.subjectName.trim(), schoolId } },
      update: {},
      create: { name: data.subjectName.trim(), schoolId },
    });

    const classRecord = await prisma.class.findUnique({ where: { id: data.classId } });
    if (!classRecord || classRecord.schoolId !== schoolId) throw new Error("Class not found");
    if (session.user.role === "teacher" && !(session.user.classIds || []).includes(data.classId)) {
      throw new Error("Forbidden");
    }

    const termNames = ["1st Term", "2nd Term", "Final Term"];
    for (const t of data.terms) {
      const student = await prisma.student.findUnique({ where: { id: t.studentId } });
      if (!student || student.classId !== data.classId) continue;
      const vals = [t.first, t.second, t.final];
      for (let i = 0; i < 3; i++) {
        const v = vals[i];
        if (v === null || v === undefined) continue;
        const percentage = data.totalMarks > 0 ? (v / data.totalMarks) * 100 : 0;
        await prisma.score.upsert({
          where: {
            studentId_subjectId_testName: {
              studentId: t.studentId,
              subjectId: subjectRecord.id,
              testName: termNames[i],
            },
          },
          update: {
            marksObtained: v,
            totalMarks: data.totalMarks,
            percentage: Number(percentage.toFixed(2)),
            isAbsent: false,
            testDate: new Date(),
          },
          create: {
            studentId: t.studentId,
            subjectId: subjectRecord.id,
            testName: termNames[i],
            testDate: new Date(),
            marksObtained: v,
            totalMarks: data.totalMarks,
            percentage: Number(percentage.toFixed(2)),
            isAbsent: false,
          },
        });
      }
    }

    revalidatePath("/dashboard/term-marks");
    revalidatePath("/dashboard");
    revalidateTag('leaderboard')
    return { success: true, message: "Term marks saved successfully." };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}