'use server'

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { revalidatePath } from "next/cache";

export async function updateGradingScaleAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || session.user.role !== "school") {
    return { success: false, error: "Only school admins can update the grading scale." };
  }

  const schoolId = session.user.id;
  const raw = String(formData.get("gradingScale") || "").trim();

  // Validate JSON
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("must be an array");
      for (const b of parsed) {
        if (typeof b.min !== "number" || typeof b.grade !== "string") {
          throw new Error("each band needs numeric 'min' and string 'grade'");
        }
      }
    } catch (e: any) {
      return { success: false, error: `Invalid grading scale JSON: ${e.message}` };
    }
  }

  await prisma.school.update({
    where: { id: schoolId },
    data: { gradingScale: raw || null },
  });

  await logAudit({
    schoolId,
    actorId: session.user.id,
    actorName: session.user.name || session.user.username || "School",
    actorRole: "school",
    action: "GRADING_SCALE_UPDATE",
    entityType: "School",
    entityId: schoolId,
    summary: "Updated custom grading scale",
    metadata: { gradingScale: raw || null },
  });

  revalidatePath("/dashboard/grading");
  revalidatePath("/dashboard/settings");
  return { success: true, message: "Grading scale saved." };
}