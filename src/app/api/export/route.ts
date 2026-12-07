import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { requireSchoolOrTeacherAccess } from '@/app/dashboard/auth-utils'
import prisma from '@/lib/prisma'
import { toCsv, csvResponse } from '@/lib/csv'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const access = await requireSchoolOrTeacherAccess()
  if (!access) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const type = req.nextUrl.searchParams.get('type') || 'roster'
  const schoolId = access.schoolId as string
  const isAdmin = access.isAdmin

  const schoolFilter = isAdmin ? {} : { schoolId }

  if (type === 'roster') {
    const students = await prisma.student.findMany({
      where: { class: { schoolId } },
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
      where: { student: { class: { schoolId } } },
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
      where: { schoolId },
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
      where: { student: { class: { schoolId } } },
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
