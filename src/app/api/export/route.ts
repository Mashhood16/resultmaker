import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { requireSchoolOrTeacherAccess } from '@/app/dashboard/auth-utils'
import prisma from '@/lib/prisma'
import { toCsv, csvResponse } from '@/lib/csv'

export const dynamic = 'force-dynamic'

const exportRateLimitMap = new Map<string, { count: number; resetAt: number }>()
function checkExportRateLimit(userId: string): boolean {
  const now = Date.now()
  const record = exportRateLimitMap.get(userId)
  if (!record || record.resetAt <= now) {
    exportRateLimitMap.set(userId, { count: 1, resetAt: now + 60 * 1000 })
    return true
  }
  if (record.count >= 20) return false
  record.count += 1
  return true
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!checkExportRateLimit(session.user.id)) {
    return NextResponse.json({ error: 'Rate limit exceeded. Please try again later.' }, { status: 429 })
  }

  let access: Awaited<ReturnType<typeof requireSchoolOrTeacherAccess>>
  try {
    access = await requireSchoolOrTeacherAccess()
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  if (!access) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const type = req.nextUrl.searchParams.get('type') || 'roster'
  const schoolId = access.schoolId as string | null
  const isAdmin = access.isAdmin
  const isTeacher = access.isTeacher
  const teacherClassIds = access.classIds || []

  if (isAdmin || !schoolId) {
    return NextResponse.json({ error: 'Forbidden: export requires a school context.' }, { status: 403 })
  }

  // Teachers may only export data for their assigned classes.
  const classScope = isTeacher ? { in: teacherClassIds } : undefined

  if (type === 'roster') {
    const students = await prisma.student.findMany({
      where: {
        class: {
          ...(schoolId ? { schoolId } : {}),
          ...(classScope ? { id: classScope } : {}),
        },
      },
      include: { class: true },
      orderBy: [{ class: { name: 'asc' } }, { rollNumber: 'asc' }],
    })
    const csv = toCsv(students.map((s) => ({
      class: s.class.name,
      rollNumber: s.rollNumber,
      name: s.name,
      fatherName: s.fatherName,
      fatherPhone: s.fatherPhone,
      parentEmail: s.parentEmail,
      section: s.section,
      studyGroup: s.studyGroup,
      showInLeaderboard: s.showInLeaderboard,
    })))
    return csvResponse('roster.csv', csv)
  }

  if (type === 'scores') {
    const scores = await prisma.score.findMany({
      where: {
        student: {
          class: {
            ...(schoolId ? { schoolId } : {}),
            ...(classScope ? { id: classScope } : {}),
          },
        },
      },
      include: { student: { include: { class: true } }, subject: true },
      orderBy: { createdAt: 'desc' },
    })
    const csv = toCsv(scores.map((s) => ({
      class: s.student.class.name,
      rollNumber: s.student.rollNumber,
      student: s.student.name,
      subject: s.subject.name,
      testName: s.testName,
      testDate: s.testDate ? s.testDate.toISOString().slice(0, 10) : '',
      marksObtained: s.marksObtained,
      totalMarks: s.totalMarks,
      percentage: s.percentage,
      isAbsent: s.isAbsent,
    })))
    return csvResponse('scores.csv', csv)
  }

  if (type === 'attendance') {
    const records = await prisma.attendanceRecord.findMany({
      where: {
        ...(schoolId ? { schoolId } : {}),
        ...(classScope ? { classId: classScope } : {}),
      },
      include: { student: true, class: true },
      orderBy: { date: 'desc' },
    })
    const csv = toCsv(records.map((r) => ({
      date: r.date.toISOString().slice(0, 10),
      class: r.class.name,
      rollNumber: r.student.rollNumber,
      student: r.student.name,
      status: r.status,
      method: r.method,
      note: r.note,
    })))
    return csvResponse('attendance.csv', csv)
  }

  if (type === 'messages') {
    const msgs = await prisma.whatsAppQueue.findMany({
      where: {
        student: {
          class: {
            ...(schoolId ? { schoolId } : {}),
            ...(classScope ? { id: classScope } : {}),
          },
        },
      },
      include: { student: { include: { class: true } } },
      orderBy: { createdAt: 'desc' },
    })
    const csv = toCsv(msgs.map((m) => ({
      createdAt: m.createdAt.toISOString(),
      status: m.status,
      phone: m.phone,
      class: m.student?.class?.name ?? '',
      student: m.student?.name ?? '',
      message: m.message,
      fallbackChannel: m.fallbackChannel,
      fallbackStatus: m.fallbackStatus,
      fallbackError: m.fallbackError,
    })))
    return csvResponse('messages.csv', csv)
  }

  return NextResponse.json({ error: 'Unknown export type' }, { status: 400 })
}