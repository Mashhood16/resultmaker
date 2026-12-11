'use server'

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function generatePayrollAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "school" && session.user.role !== "admin")) return;
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) return;

  const month = String(formData.get("month") || "").trim();
  if (!month) return;

  const staff = await prisma.staff.findMany({ where: { schoolId } });
  for (const s of staff) {
    const base = s.salary ?? 0;
    const existing = await prisma.payrollRecord.findFirst({
      where: { schoolId, staffId: s.id, month },
    });
    if (existing) continue;
    await prisma.payrollRecord.create({
      data: {
        schoolId,
        staffId: s.id,
        month,
        baseSalary: base,
        deductions: 0,
        netAmount: base,
        status: "DRAFT",
      },
    });
  }

  revalidatePath("/dashboard/payroll");
}