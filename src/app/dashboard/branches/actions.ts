'use server'

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function addBranchAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "admin")) {
    return { success: false, error: "Not authorized." };
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) return { success: false, error: "No school context." };

  const name = String(formData.get("name") || "").trim();
  if (!name) return { success: false, error: "Name is required." };
  const address = String(formData.get("address") || "").trim() || null;

  await prisma.branch.create({ data: { schoolId, name, address } });
  revalidatePath("/dashboard/branches");
  return { success: true, message: "Branch added." };
}

export async function deleteBranchAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "admin")) {
    return { success: false, error: "Not authorized." };
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  const id = String(formData.get("id") || "");
  if (!id || !schoolId) return { success: false, error: "Missing id." };

  await prisma.branch.deleteMany({ where: { id, schoolId } });
  revalidatePath("/dashboard/branches");
  return { success: true, message: "Deleted." };
}