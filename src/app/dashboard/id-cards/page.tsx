import { auth } from '@/auth'
import prisma from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { IdCard } from 'lucide-react'
import { IdCardsClient } from './id-cards-client'

export const dynamic = 'force-dynamic'

export default async function IdCardsPage({
  searchParams,
}: {
  searchParams: { classId?: string }
}) {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const role = session.user.role
  if (role !== 'school' && role !== 'teacher' && role !== 'admin') redirect('/dashboard')

  const schoolId = role === 'school' ? session.user.id : session.user.schoolId
  if (!schoolId) redirect('/dashboard')

  const school = await prisma.school.findUnique({
    where: { id: schoolId },
    select: { name: true, logoUrl: true, primaryColor: true, tagline: true },
  })

  const classes = await prisma.class.findMany({
    where: {
      schoolId,
      ...(role === 'teacher' ? { id: { in: session.user.classIds || [] } } : {}),
    },
    orderBy: { name: 'asc' },
    select: { id: true, name: true },
  })

  const selectedClassId = searchParams.classId || classes[0]?.id

  const students = selectedClassId
    ? await prisma.student.findMany({
        where: { classId: selectedClassId },
        include: { class: { select: { name: true } } },
        orderBy: [{ rollNumber: 'asc' }, { name: 'asc' }],
      })
    : []

  return (
    <div className="p-4 md:p-8 w-full max-w-6xl mx-auto">
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
          <IdCard className="w-7 h-7 text-primary" /> Student ID Cards
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Design, preview, download and print digital ID cards for your students.
        </p>
      </header>

      <IdCardsClient
        school={school}
        classes={classes}
        selectedClassId={selectedClassId}
        students={students as any}
      />
    </div>
  )
}