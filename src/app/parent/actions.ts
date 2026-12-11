'use server'

import prisma from "@/lib/prisma";
import { headers } from "next/headers";
import { loginRateLimiter } from "@/lib/rate-limit";
import {
  clearParentSessionCookie,
  getParentSession,
  normalizePhoneTail,
  setParentSessionCookie,
} from "@/lib/parent-auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function parentLoginAction(
  _prevState: { error?: string } | null,
  formData: FormData
): Promise<{ error?: string }> {
  const hdrs = headers();
  const forwarded = hdrs.get("x-forwarded-for");
  const ip = (forwarded ? forwarded.split(",")[0].trim() : null) || hdrs.get("x-real-ip") || "unknown";
  const throttleKey = `parent_${ip}`;
  const rl = await loginRateLimiter.check(throttleKey);
  if (!rl.allowed) {
    return { error: `Too many attempts. Please wait ${rl.remainingMinutes || 15} minute(s).` };
  }

  const rawPhone = String(formData.get("phone") || "").trim();
  const rawCode = String(formData.get("rollOrCnic") || "").trim();

  const phoneTail = normalizePhoneTail(rawPhone);
  if (phoneTail.length < 9) {
    return { error: "Please enter a valid parent phone number." };
  }
  if (!rawCode) {
    return { error: "Please enter your child's Roll Number or Father CNIC." };
  }

  const candidates = await prisma.student.findMany({
    where: {
      fatherPhone: { not: null },
      OR: [
        { rollNumber: { equals: rawCode, mode: "insensitive" } },
        { fatherCnic: { equals: rawCode, mode: "insensitive" } },
      ],
    },
    select: {
      id: true,
      fatherPhone: true,
    },
    take: 25,
  });

  const matched = candidates.find(
    (s) => s.fatherPhone && normalizePhoneTail(s.fatherPhone) === phoneTail
  );

  if (!matched) {
    await loginRateLimiter.recordFailure(throttleKey);
    return {
      error:
        "No matching student record found. Check your registered phone number and Roll Number / CNIC.",
    };
  }

  await loginRateLimiter.clear(throttleKey);
  setParentSessionCookie(phoneTail, matched.id);
  revalidatePath("/parent");
  redirect("/parent");
}

export async function switchParentChildAction(formData: FormData) {
  const session = getParentSession();
  if (!session) redirect("/parent");

  const studentId = String(formData.get("studentId") || "");
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { id: true, fatherPhone: true },
  });

  if (
    student &&
    student.fatherPhone &&
    normalizePhoneTail(student.fatherPhone) === session.phoneTail
  ) {
    setParentSessionCookie(session.phoneTail, student.id);
  }

  revalidatePath("/parent");
  redirect("/parent");
}

export async function parentLogoutAction() {
  clearParentSessionCookie();
  revalidatePath("/parent");
  redirect("/parent");
}

export async function submitParentFeedbackAction(formData: FormData) {
  const session = getParentSession();
  if (!session) return { success: false, error: "Not authenticated." };

  const student = await prisma.student.findUnique({
    where: { id: session.studentId },
    select: { id: true, name: true, class: { select: { schoolId: true, school: { select: { id: true } } } } },
  });
  if (!student) return { success: false, error: "Student not found." };

  const schoolId = student.class.school.id;
  const rating = Number(formData.get("rating") || 0);
  const comment = String(formData.get("comment") || "").trim() || null;
  const authorName = student.name + " (parent)";

  if (!rating || rating < 1 || rating > 5) {
    return { success: false, error: "Please select a rating from 1 to 5." };
  }

  await prisma.feedback.create({
    data: {
      schoolId,
      studentId: student.id,
      rating,
      comment,
      authorName,
    },
  });

  revalidatePath("/parent");
  revalidatePath("/dashboard/feedback");
  return { success: true, message: "Thanks for your feedback!" };
}
