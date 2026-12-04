'use server'

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { extractPhoneNumbers } from "@/lib/phone-utils";
import { logAudit } from "@/lib/audit";
import { revalidatePath } from "next/cache";
import QRCode from "qrcode";

function parseDateMidnightUtc(dateStr?: string): Date {
  const iso = dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
    ? dateStr
    : new Date().toISOString().slice(0, 10);
  return new Date(`${iso}T00:00:00.000Z`);
}

async function getAuthorizedSchoolContext() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  const role = session.user.role;
  if (role !== "school" && role !== "teacher" && role !== "admin") {
    throw new Error("Forbidden");
  }
  const schoolId = role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) throw new Error("School context missing");
  return { session, role, schoolId };
}

export async function getAttendanceBoardAction(classId: string, dateStr: string) {
  const { session, role, schoolId } = await getAuthorizedSchoolContext();
  if (role === "teacher" && !session.user.classIds?.includes(classId)) {
    throw new Error("Forbidden: You do not have access to this class.");
  }

  const targetDate = parseDateMidnightUtc(dateStr);

  const students = await prisma.student.findMany({
    where: { classId, class: { schoolId } },
    orderBy: [{ rollNumber: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      rollNumber: true,
      section: true,
      fatherPhone: true,
      attendanceRecords: {
        where: { date: targetDate },
        take: 1,
      },
    },
  });

  const rows = await Promise.all(
    students.map(async (s) => {
      const qrPayload = `RMQR:${s.id}`;
      const qrDataUrl = await QRCode.toDataURL(qrPayload, {
        width: 180,
        margin: 1,
      });
      const rec = s.attendanceRecords[0] || null;
      return {
        studentId: s.id,
        name: s.name,
        rollNumber: s.rollNumber,
        section: s.section,
        hasPhone: Boolean(s.fatherPhone),
        qrPayload,
        qrDataUrl,
        status: rec ? rec.status : null,
        method: rec ? rec.method : null,
        checkedInAt: rec ? rec.checkedInAt.toISOString() : null,
      };
    })
  );

  return rows;
}

export async function markAttendanceByQrAction(
  rawInput: string,
  classId: string,
  dateStr: string,
  status: "PRESENT" | "LATE" = "PRESENT"
) {
  const { session, role, schoolId } = await getAuthorizedSchoolContext();
  if (role === "teacher" && !session.user.classIds?.includes(classId)) {
    return { success: false, error: "Forbidden: No access to this class." };
  }

  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { success: false, error: "Empty QR / Roll Number input." };
  }

  let student = null;
  if (trimmed.startsWith("RMQR:")) {
    const studentId = trimmed.slice(5).trim();
    student = await prisma.student.findFirst({
      where: {
        id: studentId,
        class: { schoolId },
      },
    });
  } else {
    student = await prisma.student.findFirst({
      where: {
        classId,
        class: { schoolId },
        OR: [{ id: trimmed }, { rollNumber: trimmed }],
      },
    });
  }

  if (!student) {
    return { success: false, error: `No matching student found for "${trimmed}".` };
  }

  if (role === "teacher" && !session.user.classIds?.includes(student.classId)) {
    return { success: false, error: "Student belongs to a class you do not teach." };
  }

  const targetDate = parseDateMidnightUtc(dateStr);
  await prisma.attendanceRecord.upsert({
    where: {
      studentId_date: {
        studentId: student.id,
        date: targetDate,
      },
    },
    update: {
      status,
      method: trimmed.startsWith("RMQR:") ? "QR" : "MANUAL",
      checkedInAt: new Date(),
      markedBy: session.user.name || session.user.username || "Staff",
    },
    create: {
      studentId: student.id,
      classId: student.classId,
      schoolId,
      date: targetDate,
      status,
      method: trimmed.startsWith("RMQR:") ? "QR" : "MANUAL",
      markedBy: session.user.name || session.user.username || "Staff",
    },
  });

  revalidatePath("/dashboard/attendance");
  return {
    success: true,
    studentName: student.name,
    rollNumber: student.rollNumber,
    status,
  };
}

export async function setManualAttendanceAction(
  studentId: string,
  dateStr: string,
  status: "PRESENT" | "LATE" | "ABSENT"
) {
  const { session, role, schoolId } = await getAuthorizedSchoolContext();
  const student = await prisma.student.findFirst({
    where: { id: studentId, class: { schoolId } },
    select: { id: true, classId: true, name: true },
  });

  if (!student) {
    return { success: false, error: "Student not found." };
  }
  if (role === "teacher" && !session.user.classIds?.includes(student.classId)) {
    return { success: false, error: "Forbidden." };
  }

  const targetDate = parseDateMidnightUtc(dateStr);
  await prisma.attendanceRecord.upsert({
    where: {
      studentId_date: {
        studentId: student.id,
        date: targetDate,
      },
    },
    update: {
      status,
      method: "MANUAL",
      markedBy: session.user.name || session.user.username || "Staff",
    },
    create: {
      studentId: student.id,
      classId: student.classId,
      schoolId,
      date: targetDate,
      status,
      method: "MANUAL",
      markedBy: session.user.name || session.user.username || "Staff",
    },
  });

  revalidatePath("/dashboard/attendance");
  return { success: true };
}

export async function sendAbsenteeAlertsAction(classId: string, dateStr: string) {
  const { session, role, schoolId } = await getAuthorizedSchoolContext();
  if (role === "teacher" && !session.user.classIds?.includes(classId)) {
    return { success: false, error: "Forbidden." };
  }

  const targetDate = parseDateMidnightUtc(dateStr);
  const school = await prisma.school.findUnique({
    where: { id: schoolId },
    select: { name: true, senderName: true },
  });

  const absentees = await prisma.attendanceRecord.findMany({
    where: {
      classId,
      schoolId,
      date: targetDate,
      status: "ABSENT",
    },
    include: {
      student: { select: { id: true, name: true, fatherPhone: true } },
      class: { select: { name: true } },
    },
  });

  if (absentees.length === 0) {
    return { success: false, error: "No students are marked ABSENT for this date." };
  }

  const senderLabel = school?.senderName || school?.name || "School Administration";
  const accountId = role === "teacher" ? `teacher_${session.user.id}` : `school_${schoolId}`;
  let queued = 0;

  for (const rec of absentees) {
    if (!rec.student.fatherPhone) continue;
    const phones = extractPhoneNumbers(rec.student.fatherPhone);
    const msg = `Assalam-o-Alaikum, ${rec.student.name} (${rec.class.name}) was marked ABSENT today (${dateStr}).\n\n— ${senderLabel}`;
    for (const phone of phones) {
      await prisma.whatsAppQueue.create({
        data: {
          studentId: rec.student.id,
          phone,
          message: msg,
          status: "PENDING",
          accountId,
        },
      });
      queued++;
    }
  }

  await logAudit({
    schoolId,
    actorId: session.user.id,
    actorName: session.user.name || session.user.username || "Staff",
    actorRole: role,
    action: "WHATSAPP_QUEUE",
    entityType: "AttendanceRecord",
    entityId: `${classId}:${dateStr}`,
    summary: `Queued ${queued} absentee WhatsApp alerts for ${dateStr}`,
  });

  revalidatePath("/dashboard/uploads");
  return { success: true, queued };
}
