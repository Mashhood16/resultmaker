import prisma from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { unstable_cache } from 'next/cache'
import Link from 'next/link'
import { AlertCircle, Home, GraduationCap, Globe, Lock, LogIn, ClipboardList } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: { classId: string } }) {
  const cls = await getCachedPublicClass(params.classId).catch(() => null)
  return {
    title: `${cls?.name ?? 'Class'} Homework - CendroClass`,
    description: `Homework assignments for ${cls?.name ?? 'this class'} on CendroClass.`,
  }
}

const getCachedPublicClass = unstable_cache(
  async (classId: string) => prisma.class.findUnique({ where: { id: classId }, include: { school: { select: { id: true, name: true } } } }),
  ['public-class-hw'],
  { revalidate: 300 }
)

const getCachedHomework = unstable_cache(
  async (classId: string) => prisma.homework.findMany({
    where: { classId },
    include: { subject: true },
    orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
  }),
  ['public-homework'],
  { revalidate: 300 }
)

export default async function PublicHomeworkPage({ params }: { params: { classId: string } }) {
  const classData = await getCachedPublicClass(params.classId)
  if (!classData) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-card border border-border rounded-2xl p-8 text-center space-y-4 shadow-xl">
          <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto border border-red-500/20">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Class Not Found</h2>
          <div className="pt-2">
            <Link href="/"><Button variant="outline" className="border-border"><Home className="w-4 h-4 mr-2" />Return to Home</Button></Link>
          </div>
        </div>
      </div>
    )
  }

  const homework = await getCachedHomework(classData.id)
  const today = new Date().toISOString().slice(0, 10)

  return (
    <div className="min-h-screen bg-background text-foreground p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="bg-card/60 border border-border/80 backdrop-blur-xl p-6 rounded-3xl shadow-xl">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
              <GraduationCap className="w-3.5 h-3.5" />
              {classData.school?.name || 'School'}
            </span>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-xs py-0.5 px-2 flex items-center gap-1">
              <Globe className="w-3 h-3" /> Public Access
            </Badge>
            <Badge variant="outline" className="bg-muted/10 text-muted-foreground border-border text-xs py-0.5 px-2 flex items-center gap-1">
              <Lock className="w-3 h-3" /> Read-Only
            </Badge>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">Homework</h1>
          <p className="text-sm text-muted-foreground mt-1">Assignments and due dates for {classData.name}.</p>
          <div className="mt-4">
            <Link href={`/public/leaderboard/${classData.id}/materials`}>
              <Button variant="outline" size="sm" className="border-border">Study Materials</Button>
            </Link>
            <Link href={`/public/leaderboard/${classData.id}/syllabus`} className="ml-2">
              <Button variant="outline" size="sm" className="border-border">Syllabus</Button>
            </Link>
          </div>
        </header>

        {homework.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground bg-card/30 rounded-3xl border border-border/50 border-dashed">
            <ClipboardList className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>No homework assigned yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {homework.map((h) => {
              const overdue = h.dueDate && h.dueDate.toISOString().slice(0, 10) < today;
              return (
                <div key={h.id} className="bg-card/70 border border-border rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-semibold text-foreground flex items-center gap-2">
                      {h.title}
                      {overdue && <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">Overdue</span>}
                    </div>
                    {h.dueDate && <span className="text-xs text-muted-foreground">Due: {h.dueDate.toISOString().slice(0, 10)}</span>}
                  </div>
                  <div className="text-xs text-muted-foreground mb-2">{h.subject?.name || 'General'}</div>
                  {h.description && <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{h.description}</p>}
                </div>
              )
            })}
          </div>
        )}

        <footer className="pt-8 pb-12 text-center text-xs text-muted-foreground border-t border-border/40">
          <p>This is a read-only public view provided by the school.</p>
          <Link href="/login" className="text-primary hover:underline mt-2 inline-block"><LogIn className="w-3 h-3 inline mr-1" />Staff Sign In</Link>
        </footer>
      </div>
    </div>
  )
}
