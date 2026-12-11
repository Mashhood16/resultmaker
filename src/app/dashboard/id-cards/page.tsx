import { auth } from '@/auth'
import prisma from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { IdCard, Printer } from 'lucide-react'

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

  const accent = school?.primaryColor || '#4f46e5'

  return (
    <div className="p-4 md:p-8 w-full max-w-6xl mx-auto">
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          .no-print { display: none !important; }
          .id-card-grid { gap: 8mm; }
          .id-card { break-inside: avoid; page-break-inside: avoid; }
          body { background: white !important; }
        }
      ` }} />
      <script dangerouslySetInnerHTML={{ __html: `const b=document.getElementById('id-cards-print-btn'); if(b) b.onclick=()=>window.print();` }} />

      <header className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <IdCard className="w-7 h-7 text-primary" /> Student ID Cards
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Generate and print digital ID cards for your students.
          </p>
        </div>
        <div className="no-print flex items-center gap-3">
          <form method="get" className="flex items-center gap-2">
            <select
              name="classId"
              defaultValue={selectedClassId}
              className="px-3 py-2 rounded-xl border border-border bg-card text-foreground text-sm"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <button type="submit" className="px-3 py-2 rounded-xl bg-accent hover:bg-accent/80 text-foreground text-sm font-medium">
              Filter
            </button>
          </form>
          <button
            id="id-cards-print-btn"
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center gap-2"
          >
            <Printer className="w-4 h-4" /> Print
          </button>
        </div>
      </header>

      {students.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground bg-card/40 rounded-3xl border border-border border-dashed">
          No students found for the selected class.
        </div>
      ) : (
        <div className="id-card-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {students.map((s) => (
            <div
              key={s.id}
              className="id-card bg-white text-black rounded-2xl overflow-hidden shadow-lg border border-zinc-200 w-[85mm] mx-auto"
              style={{ aspectRatio: '85/54' }}
            >
              <div className="h-3 w-full" style={{ backgroundColor: accent }} />
              <div className="p-4 flex flex-col h-full">
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white overflow-hidden shrink-0"
                    style={{ backgroundColor: accent }}
                  >
                    {school?.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={school.logoUrl} alt={school?.name} className="w-full h-full object-cover" />
                    ) : (
                      (school?.name || 'S').slice(0, 1).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm leading-tight truncate">{school?.name}</div>
                    <div className="text-[10px] text-zinc-500 truncate">{school?.tagline || 'Student ID Card'}</div>
                  </div>
                </div>

                <div className="flex gap-3 flex-1">
                  <div className="w-20 h-24 bg-zinc-100 rounded-lg flex items-center justify-center text-zinc-400 text-xs border border-zinc-200 shrink-0">
                    Photo
                  </div>
                  <div className="flex-1 space-y-1 text-xs">
                    <div>
                      <div className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">Name</div>
                      <div className="font-bold text-sm leading-tight">{s.name}</div>
                    </div>
                    {s.urduName && (
                      <div>
                        <div className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">Urdu Name</div>
                        <div className="font-semibold">{s.urduName}</div>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">Roll #</div>
                        <div className="font-semibold">{s.rollNumber || '—'}</div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">Class</div>
                        <div className="font-semibold">{s.class.name}{s.section ? `-${s.section}` : ''}</div>
                      </div>
                    </div>
                    {s.fatherName && (
                      <div>
                        <div className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">Father</div>
                        <div className="font-semibold truncate">{s.fatherName}</div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-2 pt-2 border-t border-zinc-200 flex items-center justify-between text-[9px] text-zinc-500">
                  <span>Reg: {s.registrationNumber || s.id.slice(0, 8)}</span>
                  <span>{new Date().getFullYear()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}