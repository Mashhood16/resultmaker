'use server'

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath, revalidateTag } from "next/cache";

export async function addSyllabusAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin")) {
    return { success: false, error: "Not authorized." };
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) return { success: false, error: "No school context." };

  const title = String(formData.get("title") || "").trim();
  if (!title) return { success: false, error: "Title is required." };
  const content = String(formData.get("content") || "").trim() || null;
  const classIdRaw = String(formData.get("classId") || "").trim();
  const classId = classIdRaw && classIdRaw !== "all-classes" ? classIdRaw : null;
  const subjectIdRaw = String(formData.get("subjectId") || "").trim();
  const subjectId = subjectIdRaw && subjectIdRaw !== "all-subjects" ? subjectIdRaw : null;

  const sessionTerm = String(formData.get("session") || "").trim() || null;
  const status = String(formData.get("status") || "published").trim() || "published";
  const chaptersRaw = String(formData.get("chapters") || "").trim();
  const chapters = chaptersRaw ? chaptersRaw : null;
  const fileUrl = String(formData.get("fileUrl") || "").trim() || null;
  const fileName = String(formData.get("fileName") || "").trim() || null;
  const fileType = String(formData.get("fileType") || "").trim() || null;

  await prisma.syllabus.create({
    data: {
      schoolId,
      title,
      content,
      chapters,
      classId,
      subjectId,
      session: sessionTerm,
      status,
      fileUrl,
      fileName,
      fileType,
    },
  });
  revalidatePath("/dashboard/syllabus");
  revalidatePath("/public/leaderboard");
  revalidateTag("public-syllabus");
  return { success: true, message: "Syllabus added." };
}

export async function deleteSyllabusAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin")) {
    return { success: false, error: "Not authorized." };
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  const id = String(formData.get("id") || "");
  if (!id || !schoolId) return { success: false, error: "Missing id." };

  await prisma.syllabus.deleteMany({ where: { id, schoolId } });
  revalidatePath("/dashboard/syllabus");
  revalidatePath("/public/leaderboard");
  revalidateTag("public-syllabus");
  return { success: true, message: "Deleted." };
}
