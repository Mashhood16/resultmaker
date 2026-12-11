'use server'

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function generateFeesAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "admin")) return;
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) return;

  const classId = String(formData.get("classId") || "").trim();
  const amount = parseFloat(String(formData.get("amount") || "0"));
  const month = String(formData.get("month") || "").trim();
  if (!classId || !month || isNaN(amount)) return;

  const students = await prisma.student.findMany({ where: { classId } });
  for (const s of students) {
    const existing = await prisma.feeInvoice.findFirst({
      where: { schoolId, studentId: s.id, month },
    });
    if (existing) continue;
    await prisma.feeInvoice.create({
      data: { schoolId, studentId: s.id, classId, amount, month, status: "UNPAID" },
    });
  }
  revalidatePath("/dashboard/fees");
}

export async function toggleFeePaidAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "admin")) return;
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "UNPAID");
  if (!id || !schoolId) return;

  await prisma.feeInvoice.updateMany({
    where: { id, schoolId },
    data: {
      status,
      paidAt: status === "PAID" ? new Date() : null,
    },
  });
  revalidatePath("/dashboard/fees");
}