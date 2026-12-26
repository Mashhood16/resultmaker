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
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin")) {
    return { success: false, error: "Not authorized." };
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  const id = String(formData.get("id") || "");
  if (!id || !schoolId) return { success: false, error: "Missing id." };

  await prisma.homework.deleteMany({ where: { id, schoolId } });
  revalidatePath("/dashboard/homework");
  return { success: true, message: "Deleted." };
}

// --- Homework tracking ---

export async function getHomeworkTracking(homeworkId: string) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin")) {
    throw new Error("Not authorized.");
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) throw new Error("No school context.");

  const homework = await prisma.homework.findFirst({ where: { id: homeworkId, schoolId } });
  if (!homework) throw new Error("Homework not found.");

  const students = homework.classId
    ? await prisma.student.findMany({ where: { classId: homework.classId }, orderBy: { name: "asc" }, select: { id: true, name: true, rollNumber: true } })
    : [];

  const subs = await prisma.homeworkSubmission.findMany({ where: { homeworkId } });
  const subMap = new Map(subs.map((s) => [s.studentId, s]));

  return {
    homework: { id: homework.id, title: homework.title, dueDate: homework.dueDate ? homework.dueDate.toISOString().slice(0, 10) : null },
    students: students.map((st) => ({
      id: st.id,
      name: st.name,
      rollNumber: st.rollNumber,
      status: subMap.get(st.id)?.status || "PENDING",
      submittedAt: subMap.get(st.id)?.submittedAt ? subMap.get(st.id)!.submittedAt!.toISOString().slice(0, 10) : null,
    })),
  };
}

export async function setHomeworkSubmission(homeworkId: string, studentId: string, status: "PENDING" | "SUBMITTED") {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin")) {
    return { success: false, error: "Not authorized." };
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) return { success: false, error: "No school context." };

  const homework = await prisma.homework.findFirst({ where: { id: homeworkId, schoolId } });
  if (!homework) return { success: false, error: "Homework not found." };

  await prisma.homeworkSubmission.upsert({
    where: { homeworkId_studentId: { homeworkId, studentId } },
    create: { homeworkId, studentId, status, submittedAt: status === "SUBMITTED" ? new Date() : null },
    update: { status, submittedAt: status === "SUBMITTED" ? new Date() : null },
  });

  revalidatePath("/dashboard/homework");
  return { success: true };
}

export async function sendHomeworkReminder(homeworkId: string) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin")) {
    return { success: false, error: "Not authorized." };
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) return { success: false, error: "No school context." };

  const homework = await prisma.homework.findFirst({ where: { id: homeworkId, schoolId } });
  if (!homework) return { success: false, error: "Homework not found." };

  const students = homework.classId
    ? await prisma.student.findMany({ where: { classId: homework.classId }, select: { id: true, name: true, fatherPhone: true } })
    : [];

  const subs = await prisma.homeworkSubmission.findMany({ where: { homeworkId } });
  const submitted = new Set(subs.filter((s) => s.status === "SUBMITTED").map((s) => s.studentId));
  const pending = students.filter((s) => !submitted.has(s.id));

  let queued = 0;
  for (const st of pending) {
    if (!st.fatherPhone) continue;
    const due = homework.dueDate ? homework.dueDate.toISOString().slice(0, 10) : "soon";
    const msg = `Homework reminder: ${homework.title} is due ${due}. Please ensure ${st.name} completes and submits it.`;
    await prisma.whatsAppQueue.create({ data: { studentId: st.id, phone: st.fatherPhone, message: msg } });
    queued++;
  }

  return { success: true, message: `Queued ${queued} reminder(s).` };
}
