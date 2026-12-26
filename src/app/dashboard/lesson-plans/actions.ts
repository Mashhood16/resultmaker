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

  const status = String(formData.get("status") || "draft").trim() || "draft";
  const visibility = String(formData.get("visibility") || "private").trim() || "private";
  const content = String(formData.get("content") || "").trim() || null;
  const classId = String(formData.get("classId") || "").trim() || null;
  const subjectId = String(formData.get("subjectId") || "").trim() || null;
  const dateStr = String(formData.get("planDate") || "").trim();
  const planDate = dateStr ? new Date(dateStr) : null;
  const durationStr = String(formData.get("durationMinutes") || "").trim();
  const durationMinutes = durationStr ? Number(durationStr) : null;
  const data = String(formData.get("data") || "").trim() || null;

  // Validate full requirements for non-draft
  if (status !== "draft") {
    if (!classId) return { success: false, error: "Class is required to publish." };
    if (!subjectId) return { success: false, error: "Subject is required to publish." };
    if (!durationMinutes) return { success: false, error: "Duration is required to publish." };
    try {
      const parsed = data ? JSON.parse(data) : null;
      const objectives = Array.isArray(parsed?.objectives) ? parsed.objectives : [];
      if (objectives.length === 0) return { success: false, error: "At least one learning objective is required to publish." };
      const phases = Array.isArray(parsed?.phases) ? parsed.phases : [];
      if (phases.length === 0) return { success: false, error: "At least one lesson phase is required to publish." };
    } catch {
      return { success: false, error: "Invalid plan data." };
    }
  }

  await prisma.lessonPlan.create({
    data: {
      schoolId,
      title,
      content,
      classId,
      subjectId,
      teacherId: session.user.role === "teacher" ? session.user.id : null,
      status,
      visibility,
      durationMinutes: Number.isFinite(durationMinutes as number) ? durationMinutes : null,
      planDate,
      data,
    },
  });

  revalidatePath("/dashboard/lesson-plans");
  return { success: true, message: status === "draft" ? "Draft saved." : "Lesson plan saved." };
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

export async function duplicateLessonPlanAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin")) {
    return { success: false, error: "Not authorized." };
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  const id = String(formData.get("id") || "");
  if (!id || !schoolId) return { success: false, error: "Missing id." };

  const src = await prisma.lessonPlan.findFirst({ where: { id, schoolId } });
  if (!src) return { success: false, error: "Not found." };

  await prisma.lessonPlan.create({
    data: {
      schoolId,
      title: src.title + " (copy)",
      content: src.content,
      classId: src.classId,
      subjectId: src.subjectId,
      teacherId: session.user.role === "teacher" ? session.user.id : null,
      status: "draft",
      visibility: src.visibility,
      durationMinutes: src.durationMinutes,
      planDate: null,
      data: src.data,
    },
  });
  revalidatePath("/dashboard/lesson-plans");
  return { success: true, message: "Duplicated as draft." };
}