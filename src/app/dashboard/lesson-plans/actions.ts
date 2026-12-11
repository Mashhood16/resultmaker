'use server'

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function addLessonPlanAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin")) {
    return { success: false, error: "Not authorized." };
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) return { success: false, error: "No school context." };

  const title = String(formData.get("title") || "").trim();
  if (!title) return { success: false, error: "Title is required." };
  const content = String(formData.get("content") || "").trim() || null;
  const classId = String(formData.get("classId") || "").trim() || null;
  const subjectId = String(formData.get("subjectId") || "").trim() || null;
  const dateStr = String(formData.get("planDate") || "").trim();
  const planDate = dateStr ? new Date(dateStr) : null;

  await prisma.lessonPlan.create({
    data: { schoolId, title, content, classId, subjectId, planDate },
  });

  revalidatePath("/dashboard/lesson-plans");
  return { success: true, message: "Lesson plan added." };
}

export async function deleteLessonPlanAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin")) {
    return { success: false, error: "Not authorized." };
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  const id = String(formData.get("id") || "");
  if (!id || !schoolId) return { success: false, error: "Missing id." };

  await prisma.lessonPlan.deleteMany({ where: { id, schoolId } });
  revalidatePath("/dashboard/lesson-plans");
  return { success: true, message: "Deleted." };
}