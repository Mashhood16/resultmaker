'use server'

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function markStaffAttendanceAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "admin")) {
    return;
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  const staffId = String(formData.get("staffId") || "");
  const status = String(formData.get("status") || "PRESENT");
  const dateStr = String(formData.get("date") || "");
  const date = dateStr ? new Date(dateStr) : new Date();
  // normalize to UTC midnight
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

  if (!staffId || !schoolId) return;

  await prisma.staffAttendance.upsert({
    where: { staffId_date: { staffId, date: d } },
    update: { status },
    create: { staffId, schoolId, date: d, status },
  });

  revalidatePath("/dashboard/staff-attendance");
}