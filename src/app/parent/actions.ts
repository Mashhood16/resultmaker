'use server'

import prisma from "@/lib/prisma";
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
    return {
      error:
        "No matching student record found. Check your registered phone number and Roll Number / CNIC.",
    };
  }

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
