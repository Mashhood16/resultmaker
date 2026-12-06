'use server'

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { BILLING_PLANS } from "@/lib/billing";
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
  const secondaryColor = String(formData.get("secondaryColor") || "").trim() || null;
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

  if (secondaryColor && !/^#[0-9A-Fa-f]{6}$/.test(secondaryColor)) {
    return { success: false, error: "Secondary color must be a valid 6-digit hex color (e.g. #0ea5e9)." };
  }

  await prisma.school.update({
    where: { id: schoolId },
    data: {
      name,
      senderName,
      logoUrl,
      primaryColor,
      secondaryColor,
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
    metadata: { name, senderName, logoUrl, primaryColor, secondaryColor, tagline },
  });

  revalidatePath("/", "layout");
  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard");
  return { success: true, message: "School settings saved." };
}

export async function submitManualPaymentAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || session.user.role !== "school") {
    return { success: false, error: "Only school admins can submit billing payments." };
  }

  const planTier = String(formData.get("planTier") || "starter") === "pro" ? "pro" : "starter";
  const method = String(formData.get("method") || "raast").trim();
  const reference = String(formData.get("reference") || "").trim();
  const proofNote = String(formData.get("proofNote") || "").trim() || null;

  if (!reference || reference.length < 4) {
    return { success: false, error: "Please enter the Transaction ID / Raast Reference (at least 4 characters)." };
  }

  const plan = BILLING_PLANS.find((p) => p.id === planTier)!;

  const payment = await prisma.billingPayment.create({
    data: {
      schoolId: session.user.id,
      planTier,
      amountPkr: plan.pricePkr,
      method,
      reference,
      proofNote,
      status: "PENDING",
    },
  });

  await logAudit({
    schoolId: session.user.id,
    actorId: session.user.id,
    actorName: session.user.name || session.user.username || "School",
    actorRole: "school",
    action: "BILLING_UPDATE",
    entityType: "BillingPayment",
    entityId: payment.id,
    summary: `Submitted ${method.toUpperCase()} payment request for ${plan.name} (PKR ${plan.pricePkr.toLocaleString()}, Ref: ${reference})`,
    metadata: { planTier, method, reference, amountPkr: plan.pricePkr },
  });

  revalidatePath("/dashboard/settings");
  revalidatePath("/admin");
  return {
    success: true,
    message: "Payment reference submitted! Your subscription will be activated once verified.",
  };
}
