export const dynamic = 'force-dynamic'

import { StudentRosterView } from '../student-roster-view'
import { getStudentsBySchool } from '../student-actions'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import { compareRollNumbers } from '@/lib/sort-utils'

export default async function RosterPage() {
  const session = await auth()
  if (!session?.user) {
    redirect('/login')
  }
  const role = session.user.role
  if (role !== 'school' && role !== 'teacher') {
    redirect('/')
  }

  const schoolId = (role === 'school' ? session.user.id : session.user.schoolId) as string

  const school = await prisma.school.findUnique({ where: { id: schoolId }, select: { name: true, logoUrl: true, institutionType: true } })

  let rawStudents = []
  if (role === 'teacher') {
    rawStudents = await prisma.student.findMany({
      where: { class: { schoolId, id: { in: session.user.classIds || [] } } },
      include: { class: true },
      orderBy: [{ classId: 'asc' }, { name: 'asc' }]
    })
    rawStudents.sort((a, b) => {
      const classComp = a.class.name.localeCompare(b.class.name, undefined, { numeric: true })
      if (classComp !== 0) return classComp
      return compareRollNumbers(a.rollNumber, b.rollNumber, a.name, b.name)
    })
  } else {
    rawStudents = await getStudentsBySchool(schoolId)
  }
  const students = JSON.parse(JSON.stringify(rawStudents))

  return (
    <div className="p-4 md:p-8 w-full max-w-6xl mx-auto">
      <header className="mb-10">
        <h1 className="text-3xl font-bold text-foreground">
          Student Roster
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">Manage student profiles, visibility, and classes.</p>
      </header>
      
      <main className="w-full">
        <StudentRosterView initialStudents={students} role={role} school={school ? { name: school.name, logoUrl: school.logoUrl, institutionType: school.institutionType } : undefined} />
      </main>
    </div>
  )
}
