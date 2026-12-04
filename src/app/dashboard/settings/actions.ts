'use server'

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { revalidatePath } from "next/cache";

export async function updateSchoolBrandingAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || session.user.role !== "school") {
    return { success: false, error: "Only school admins can update school settings." };
  }

  const schoolId = session.user.id;
  const name = String(formData.get("name") || "").trim();
  const senderName = String(formData.get("senderName") || "").trim() || null;
  const logoUrl = String(formData.get("logoUrl") || "").trim() || null;
  const primaryColor = String(formData.get("primaryColor") || "").trim() || null;
  const tagline = String(formData.get("tagline") || "").trim() || null;

  if (!name) {
    return { success: false, error: "School name is required." };
  }

  if (logoUrl && !logoUrl.startsWith("https://") && !logoUrl.startsWith("/")) {
    return { success: false, error: "Logo URL must start with https:// or /." };
  }

  if (primaryColor && !/^#[0-9A-Fa-f]{6}$/.test(primaryColor)) {
    return { success: false, error: "Primary color must be a valid 6-digit hex color (e.g. #4f46e5)." };
  }

  await prisma.school.update({
    where: { id: schoolId },
    data: {
      name,
      senderName,
      logoUrl,
      primaryColor,
      tagline,
    },
  });

  await logAudit({
    schoolId,
    actorId: session.user.id,
    actorName: session.user.name || session.user.username || "School",
    actorRole: "school",
    action: "SCHOOL_SETTINGS_UPDATE",
    entityType: "School",
    entityId: schoolId,
    summary: `Updated school settings (name: "${name}", senderName: "${senderName || name}")`,
    metadata: { name, senderName, logoUrl, primaryColor, tagline },
  });

  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard");
  return { success: true, message: "School settings saved." };
}
