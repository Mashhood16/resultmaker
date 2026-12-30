"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function addClassTest(formData: FormData) {
  const session = await auth();
  if (!session?.user) return { error: "Not authenticated" };
  if (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin") {
    return { error: "Not allowed" };
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) return { error: "No school" };

  const title = String(formData.get("title") || "").trim();
  if (!title) return { error: "Title is required" };

  const classIdRaw = String(formData.get("classId") || "").trim();
  const subjectIdRaw = String(formData.get("subjectId") || "").trim();
  const testDateRaw = String(formData.get("testDate") || "").trim();
  const syllabus = String(formData.get("syllabus") || "").trim();

  await prisma.classTest.create({
    data: {
      schoolId,
      classId: classIdRaw || null,
      subjectId: subjectIdRaw || null,
      title,
      testDate: testDateRaw ? new Date(testDateRaw) : null,
      syllabus: syllabus || null,
    },
  });

  revalidatePath("/dashboard/class-tests");
  return { success: true };
}

export async function deleteClassTest(formData: FormData) {
  const session = await auth();
  if (!session?.user) return { error: "Not authenticated" };
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) return { error: "No school" };

  const id = String(formData.get("id") || "").trim();
  if (!id) return { error: "Missing id" };

  await prisma.classTest.deleteMany({ where: { id, schoolId } });
  revalidatePath("/dashboard/class-tests");
  return { success: true };
}
