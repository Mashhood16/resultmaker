'use server'

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function addApplicantAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "admin")) {
    return { success: false, error: "Not authorized." };
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) return { success: false, error: "No school context." };

  const name = String(formData.get("name") || "").trim();
  if (!name) return { success: false, error: "Name is required." };
  const fatherName = String(formData.get("fatherName") || "").trim() || null;
  const phone = String(formData.get("phone") || "").trim() || null;
  const classApplied = String(formData.get("classApplied") || "").trim() || null;
  const notes = String(formData.get("notes") || "").trim() || null;

  await prisma.applicant.create({ data: { schoolId, name, fatherName, phone, classApplied, notes } });
  revalidatePath("/dashboard/admissions");
  return { success: true, message: "Applicant added." };
}

export async function updateApplicantStatusAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "admin")) return;
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "APPLIED");
  if (!id || !schoolId) return;

  await prisma.applicant.updateMany({ where: { id, schoolId }, data: { status } });
  revalidatePath("/dashboard/admissions");
}

export async function deleteApplicantAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "admin")) return;
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  const id = String(formData.get("id") || "");
  if (!id || !schoolId) return;

  await prisma.applicant.deleteMany({ where: { id, schoolId } });
  revalidatePath("/dashboard/admissions");
}