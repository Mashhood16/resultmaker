'use server'

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { revalidatePath } from "next/cache";

export async function addStaffAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "admin")) {
    return { success: false, error: "Not authorized." };
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) return { success: false, error: "No school context." };

  const name = String(formData.get("name") || "").trim();
  if (!name) return { success: false, error: "Name is required." };
  const designation = String(formData.get("designation") || "").trim() || null;
  const phone = String(formData.get("phone") || "").trim() || null;
  const email = String(formData.get("email") || "").trim() || null;
  const salaryRaw = String(formData.get("salary") || "").trim();
  const salary = salaryRaw ? Number(salaryRaw) : null;

  await prisma.staff.create({
    data: { schoolId, name, designation, phone, email, salary },
  });

  await logAudit({
    schoolId,
    actorId: session.user.id,
    actorName: session.user.name || session.user.username || "School",
    actorRole: session.user.role,
    action: "STAFF_CREATE",
    entityType: "Staff",
    summary: `Added staff: ${name}`,
    metadata: { name, designation },
  });

  revalidatePath("/dashboard/staff");
  return { success: true, message: "Staff added." };
}

export async function deleteStaffAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "admin")) {
    return { success: false, error: "Not authorized." };
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  const id = String(formData.get("id") || "");
  if (!id) return { success: false, error: "Missing id." };

  await prisma.staff.deleteMany({ where: { id, schoolId: schoolId as string } });

  revalidatePath("/dashboard/staff");
  return { success: true, message: "Staff removed." };
}