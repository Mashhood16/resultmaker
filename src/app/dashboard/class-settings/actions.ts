'use server'

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function updateClassSettingsAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "admin")) return;
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) return;

  const classId = String(formData.get("classId") || "");
  if (!classId) return;

  const branchId = String(formData.get("branchId") || "").trim() || null;
  const shift = String(formData.get("shift") || "").trim() || null;
  const sessionVal = String(formData.get("session") || "").trim() || null;

  await prisma.class.updateMany({
    where: { id: classId, schoolId },
    data: { branchId, shift, session: sessionVal },
  });

  revalidatePath("/dashboard/class-settings");
}