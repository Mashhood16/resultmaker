'use server'

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function addHomeworkAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin")) {
    return { success: false, error: "Not authorized." };
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) return { success: false, error: "No school context." };

  const title = String(formData.get("title") || "").trim();
  if (!title) return { success: false, error: "Title is required." };
  const description = String(formData.get("description") || "").trim() || null;
  const classId = String(formData.get("classId") || "").trim() || null;
  const subjectId = String(formData.get("subjectId") || "").trim() || null;
  const dateStr = String(formData.get("dueDate") || "").trim();
  const dueDate = dateStr ? new Date(dateStr) : null;

  await prisma.homework.create({ data: { schoolId, title, description, classId, subjectId, dueDate } });
  revalidatePath("/dashboard/homework");
  return { success: true, message: "Homework added." };
}

export async function deleteHomeworkAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin")) return;
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  const id = String(formData.get("id") || "");
  if (!id || !schoolId) return;

  await prisma.homework.deleteMany({ where: { id, schoolId } });
  revalidatePath("/dashboard/homework");
}