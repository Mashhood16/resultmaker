import { auth } from '@/auth'
import prisma from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { EXPORT_FIELDS, fieldValue } from '@/lib/student-export-fields'

export const dynamic = 'force-dynamic'

function parseList(s: string | undefined): string[] {
  if (!s) return []
  return s.split(',').map(x => x.trim()).filter(Boolean)
}

export default async function StudentRosterPDFPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const role = session.user.role
  if (role !== 'school' && role !== 'teacher') redirect('/')

  const schoolId = (role === 'school' ? session.user.id : session.user.schoolId) as string
  const school = await prisma.school.findUnique({ where: { id: schoolId }, select: { name: true, logoUrl: true } })
  const schoolName = school?.name || 'SCHOOL'

  const fieldsParam = typeof searchParams.fields === 'string' ? searchParams.fields : ''
  const mode = (typeof searchParams.mode === 'string' ? searchParams.mode : 'combined') as 'combined' | 'detailed'
  const selectedKeys = parseList(fieldsParam)
  const defaultKeys = mode === 'detailed' ? EXPORT_FIELDS.map(f => f.key) : ['name', 'rollNumber', 'class', 'section']
  const fields = selectedKeys.length ? selectedKeys : defaultKeys

  const classFilter = parseList(typeof searchParams.classes === 'string' ? searchParams.classes : undefined)
  const sectionFilter = typeof searchParams.section === 'string' ? searchParams.section.trim() : ''
  const rollsFilter = parseList(typeof searchParams.rolls === 'string' ? searchParams.rolls : undefined)
  const studentId = typeof searchParams.studentId === 'string' ? searchParams.studentId : ''

  // Build where clause
  const where: any = { class: { schoolId } }
  if (role === 'teacher') {
    where.class.id = { in: session.user.classIds || [] }
  }
  if (studentId) {
    where.id = studentId
  }
  if (classFilter.length) {
    where.class.name = { in: classFilter }
  }
  if (sectionFilter) {
    where.section = sectionFilter
  }
  if (rollsFilter.length) {
    where.rollNumber = { in: rollsFilter }
  }

  const rawStudents = await prisma.student.findMany({
    where,
    include: { class: true },
    orderBy: [{ class: { name: 'asc' } }, { rollNumber: 'asc' }, { name: 'asc' }],
  })
  const students = JSON.parse(JSON.stringify(rawStudents))

  const isDetailed = mode === 'detailed'

  return (
    <div className="bg-zinc-200 min-h-screen text-black flex flex-col items-center">
      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        @media print {
          @page { margin: 0; size: A4 portrait; }
          @media print { .print-container { padding: 12mm; } }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: white !important; }
          .no-print { display: none !important; }
          .page-break { page-break-after: always; }
        }
        .font-sans { font-family: 'Inter', sans-serif; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #cbd5e1; padding: 4px 6px; font-size: 10px; }
        th { background: #e2e8f0; font-weight: 700; text-transform: uppercase; }
      `}} />

      <div className="p-4 bg-zinc-900 border-b border-zinc-800 no-print flex justify-between items-center sticky top-0 z-10 shadow-sm w-full text-white">
        <p className="font-medium">Student Roster Export — {students.length} students</p>
        <a href="javascript:window.print()" className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-lg font-bold transition-colors cursor-pointer">
          Print / Save as PDF
        </a>
      </div>

      <div className="print-container w-full max-w-4xl mx-auto my-6 bg-white p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-4 border-b-2 border-slate-300 pb-3">
          {school?.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={school.logoUrl} alt="logo" className="h-14 w-14 object-contain" />
          )}
          <div>
            <h1 className="text-xl font-bold text-slate-800">{schoolName}</h1>
            <p className="text-xs text-slate-500 uppercase tracking-widest">Student Roster</p>
          </div>
        </div>

        {students.length === 0 && (
          <p className="text-center text-slate-500 py-8">No students found for the selected filters.</p>
        )}

        {!isDetailed && students.length > 0 && (
          <table>
            <thead>
              <tr>
                {fields.map(k => (
                  <th key={k}>{EXPORT_FIELDS.find(f => f.key === k)?.label || k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {students.map((s: any) => (
                <tr key={s.id}>
                  {fields.map(k => (
                    <td key={k}>{fieldValue(s, k)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {isDetailed && students.map((s: any, idx: number) => (
          <div key={s.id} style={{ pageBreakAfter: idx < students.length - 1 ? 'always' : 'auto', breakAfter: idx < students.length - 1 ? 'page' : 'auto' }}>
            <div className="border border-slate-300 rounded-lg p-4">
              <h2 className="text-lg font-bold text-slate-800 mb-2">{s.name}</h2>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                {fields.map(k => (
                  <div key={k} className="flex gap-2">
                    <span className="font-semibold text-slate-500 text-xs uppercase">{EXPORT_FIELDS.find(f => f.key === k)?.label || k}:</span>
                    <span className="text-slate-800">{fieldValue(s, k)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

    </div>
  )
}