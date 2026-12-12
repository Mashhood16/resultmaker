import { ClassesView } from './classes-view'
import prisma from '@/lib/prisma'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { unstable_cache } from 'next/cache'
import { Home, AlertTriangle, CheckCircle2, MessageSquare, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

import { AnalyticsSection } from './analytics-section'
import { DashboardSetupChecklist } from '@/components/dashboard-setup-checklist'

const getDashboardOverviewData = unstable_cache(
  async (userId: string, role: string, schoolId: string | null, classIds: string[]) => {
    let rawClasses: any[] = []
    if (role === 'school' && schoolId) {
      rawClasses = await prisma.class.findMany({
        where: { schoolId },
        select: { id: true, name: true, _count: { select: { students: true } } },
        orderBy: { name: 'asc' }
      })
    } else if (role === 'teacher' && schoolId) {
      rawClasses = await prisma.class.findMany({
        where: { schoolId, id: { in: classIds } },
        select: { id: true, name: true, _count: { select: { students: true } } },
        orderBy: { name: 'asc' }
      })
    }
    const classes = JSON.parse(JSON.stringify(rawClasses))
    const ids = rawClasses.map((c: any) => c.id)
    const totalStudents = rawClasses.reduce((sum: number, c: any) => sum + (c._count?.students || 0), 0)
    const accountId = userId
    const queueScope =
      role === 'teacher'
        ? {
            OR: [
              { accountId: `teacher_${userId}` },
              ...(ids.length > 0 ? [{ student: { classId: { in: ids } }, accountId: null }] : []),
            ],
          }
        : {
            OR: [
              ...(accountId ? [{ accountId }] : []),
              ...(ids.length > 0 ? [{ student: { classId: { in: ids } } }] : []),
            ],
          }

    const [pendingMsgCount, failedMsgCount, sentMsgCount, scoreCount, schoolInfo, waAuthCount] =
      await Promise.all([
        prisma.whatsAppQueue.count({ where: { status: 'PENDING', ...queueScope } }),
        prisma.whatsAppQueue.count({ where: { status: 'FAILED', ...queueScope } }),
        prisma.whatsAppQueue.count({ where: { status: 'SENT', ...queueScope } }),
        ids.length > 0
          ? prisma.score.count({ where: { student: { classId: { in: ids } } } })
          : Promise.resolve(0),
        schoolId
          ? prisma.school.findUnique({ where: { id: schoolId }, select: { senderName: true, logoUrl: true } })
          : Promise.resolve(null),
        accountId
          ? prisma.whatsAppAuth.count({ where: { id: { contains: accountId } } })
          : Promise.resolve(0),
      ])

    return {
      rawClasses: classes,
      classIds: ids,
      totalStudents,
      pendingMsgCount,
      failedMsgCount,
      sentMsgCount,
      scoreCount,
      schoolInfo,
      waAuthCount,
    }
  },
  ['dashboard-overview'],
  { revalidate: 120, tags: ['dashboard'] }
)

export default async function DashboardOverview() {
  const session = await auth()
  if (!session?.user) {
    redirect('/login')
  }

  const role = session.user.role

  if (role === 'admin') {
    redirect('/admin')
  }
  
  if (role === 'student') {
    const classId = session.user.classIds?.[0]
    if (classId) {
      const studentClass = await prisma.class.findUnique({ where: { id: classId } })
      if (studentClass) {
        redirect(`/leaderboard/${encodeURIComponent(studentClass.name)}`)
      } else {
        redirect('/')
      }
    } else {
      redirect('/')
    }
  }

  // Teacher or School logic
  const schoolId = role === 'school' ? session.user.id : session.user.schoolId

  const cached = await getDashboardOverviewData(
    session.user.id,
    role as string,
    schoolId ?? null,
    session.user.classIds || []
  )

  const rawClasses = cached.rawClasses
  const classes = rawClasses
  const classIds = cached.classIds
  const totalStudents = cached.totalStudents
  const pendingMsgCount = cached.pendingMsgCount
  const failedMsgCount = cached.failedMsgCount
  const sentMsgCount = cached.sentMsgCount
  const scoreCount = cached.scoreCount
  const schoolInfo = cached.schoolInfo
  const waAuthCount = cached.waAuthCount

  const unsentTotal = pendingMsgCount + failedMsgCount

  // Quick stats for new modules
  const [staffCount, applicantCount, outstandingFees] = schoolId
    ? await Promise.all([
        prisma.staff.count({ where: { schoolId } }),
        prisma.applicant.count({ where: { schoolId, status: "APPLIED" } }),
        prisma.feeInvoice.aggregate({ where: { schoolId, status: "UNPAID" }, _sum: { amount: true } }),
      ])
    : [0, 0, { _sum: { amount: 0 } }]

  return (
    <div className="p-4 md:p-8 w-full max-w-6xl mx-auto">
      {/* Unsent WhatsApp Messages Banner — First thing any teacher sees */}
      {unsentTotal > 0 ? (
        <div className="mb-6 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-foreground">
                {unsentTotal} WhatsApp {unsentTotal === 1 ? 'message is' : 'messages are'} not sent yet
              </div>
              <div className="text-xs text-muted-foreground">
                {pendingMsgCount} pending • {failedMsgCount} failed — check your WhatsApp connection or send via SMS/Email fallback.
              </div>
            </div>
          </div>
          <Link href="/dashboard/uploads">
            <Button size="sm" className="bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded-xl">
              <MessageSquare className="w-4 h-4 mr-1.5" />
              Open Queue
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </Link>
        </div>
      ) : (
        <div className="mb-6 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>All queued WhatsApp messages are sent (0 pending or failed).</span>
          </div>
          <Link href="/dashboard/uploads" className="text-xs font-semibold text-muted-foreground hover:text-foreground">
            View Queue →
          </Link>
        </div>
      )}

      <DashboardSetupChecklist
        hasRoster={rawClasses.length > 0 && totalStudents > 0}
        hasBranding={Boolean(schoolInfo?.senderName || schoolInfo?.logoUrl)}
        hasWhatsapp={waAuthCount > 0 || sentMsgCount > 0}
        hasScores={scoreCount > 0}
        isSchoolAdmin={role === 'school'}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <div className="bg-card/70 border border-border rounded-2xl p-4">
          <div className="text-xs text-muted-foreground uppercase">Classes</div>
          <div className="text-2xl font-bold text-foreground mt-1">{rawClasses.length}</div>
        </div>
        <div className="bg-card/70 border border-border rounded-2xl p-4">
          <div className="text-xs text-muted-foreground uppercase">Students</div>
          <div className="text-2xl font-bold text-foreground mt-1">{totalStudents}</div>
        </div>
        <div className="bg-card/70 border border-border rounded-2xl p-4">
          <div className="text-xs text-muted-foreground uppercase">Staff</div>
          <div className="text-2xl font-bold text-foreground mt-1">{staffCount}</div>
        </div>
        <div className="bg-card/70 border border-border rounded-2xl p-4">
          <div className="text-xs text-muted-foreground uppercase">Pending Admissions</div>
          <div className="text-2xl font-bold text-foreground mt-1">{applicantCount}</div>
        </div>
      </div>
      {outstandingFees._sum.amount ? (
        <div className="mb-6 rounded-2xl border border-amber-500/30 bg-amber-500/5 px-4 py-2.5 text-xs text-amber-300">
          Outstanding fees: <span className="font-semibold">{outstandingFees._sum.amount.toLocaleString()}</span>
        </div>
      ) : null}

      <header className="flex flex-col md:flex-row justify-between items-center mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Overview
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">Manage your classes and access leaderboards.</p>
        </div>
        <div className="flex gap-4">
          <Link href="/">
            <Button variant="outline" className="border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground shadow-sm">
              <Home className="w-4 h-4 mr-2" />
              Home
            </Button>
          </Link>
        </div>
      </header>
      
      <main className="w-full">
        <AnalyticsSection classIds={classIds} />
        <ClassesView classes={classes} />
      </main>
    </div>
  )
}
