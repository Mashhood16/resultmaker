import prisma from '@/lib/prisma'
import { unstable_cache } from 'next/cache'
import Link from 'next/link'
import { AlertCircle, Home, GraduationCap, Globe, Lock, LogIn, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: { classId: string } }) {
  const cls = await getCachedPublicClass(params.classId).catch(() => null)
  return {
    title: `${cls?.name ?? 'Class'} Syllabus - CendroClass`,
    description: `Syllabus and chapters for ${cls?.name ?? 'this class'} on CendroClass.`,
  }
}

const getCachedPublicClass = unstable_cache(
  async (classId: string) => prisma.class.findUnique({ where: { id: classId }, include: { school: { select: { id: true, name: true } } } }),
  ['public-class-syl'],
  { revalidate: 300 }
)

const getCachedSyllabus = unstable_cache(
  async (classId: string) => prisma.syllabus.findMany({
    where: {
      OR: [
        { classId, status: { notIn: ['draft', 'archived'] } },
        { classId: null, status: { notIn: ['draft', 'archived'] } },
      ],
    },
    include: { subject: true },
    orderBy: { createdAt: 'desc' },
  }),
  ['public-syllabus'],
  { revalidate: 300 }
)

export default async function PublicSyllabusPage({ params }: { params: { classId: string } }) {
  const classData = await getCachedPublicClass(params.classId)
  if (!classData) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-card border border-border rounded-2xl p-8 text-center space-y-4 shadow-xl">
          <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto border border-red-500/20">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Class Not Found</h2>
        </div>
      </div>
    )
  }

  const items = await getCachedSyllabus(classData.id)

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
          <h1 className="text-3xl font-extrabold tracking-tight">Syllabus</h1>
          <p className="text-sm text-muted-foreground mt-1">Syllabus and chapters for {classData.name}.</p>
          <div className="mt-4 flex gap-2">
            <Link href={`/public/leaderboard/${classData.id}/materials`}><Button variant="outline" size="sm" className="border-border">Study Materials</Button></Link>
            <Link href={`/public/leaderboard/${classData.id}/homework`}><Button variant="outline" size="sm" className="border-border">Homework</Button></Link>
          </div>
        </header>

        {items.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground bg-card/30 rounded-3xl border border-border/50 border-dashed">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>No syllabus entries yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((s: any) => (
              <div key={s.id} className="bg-card/70 border border-border rounded-2xl p-5">
                <div className="font-semibold text-foreground mb-1">{s.title}</div>
                <div className="text-xs text-muted-foreground mb-2 flex flex-wrap gap-2">
                  <span>{s.subject?.name || 'General'}</span>
                  {(s as any).session && <span>• {(s as any).session}</span>}
                </div>
                {(s as any).chapters && (
                  <div className="mb-2">
                    {(() => {
                      try {
                        const chs = JSON.parse((s as any).chapters);
                        if (!Array.isArray(chs) || chs.length === 0) return null;
                        return (
                          <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
                            {chs.map((c: any, idx: number) => (
                              <li key={idx}>
                                {c.title}
                                {c.marks ? ` — ${c.marks} marks` : ""}
                                {c.hours ? ` (${c.hours} hrs)` : ""}
                              </li>
                            ))}
                          </ul>
                        );
                      } catch {
                        return null;
                      }
                    })()}
                  </div>
                )}
                {s.content && <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{s.content}</p>}
                {(s as any).fileUrl && (
                  <div className="mt-2">
                    <a href={(s as any).fileUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-500 hover:underline inline-flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" /> {(s as any).fileName || "Attached file"}
                    </a>
                  </div>
                )}
              </div>
            ))}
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
