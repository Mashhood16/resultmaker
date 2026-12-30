import prisma from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { unstable_cache } from 'next/cache'
import Link from 'next/link'
import { Trophy, AlertCircle, Home, LogIn, GraduationCap, Globe, Lock, Book, BookOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ShareLeaderboardModal } from '@/components/share-leaderboard-modal'
import { LeaderboardContent } from '@/app/[classId]/leaderboard-content'
import { OverallLeaderboardContent } from '@/app/[classId]/overall-leaderboard-content'
import { NotebookLeaderboardContent } from '@/app/[classId]/notebook-leaderboard-content'
import { Suspense } from 'react'
import { hexToOklch } from '@/lib/color-utils'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: { classId: string; subjectId: string } }) {
  const cls = await getCachedPublicClass(params.classId).catch(() => null)
  const name = cls?.name ? `${cls.name} Leaderboard` : 'Class Leaderboard'
  return {
    title: `${name} - CendroClass`,
    description: `Public read-only leaderboard for ${cls?.name ?? 'this class'} on CendroClass.`,
  }
}

const getCachedPublicClass = unstable_cache(
  async (classId: string) =>
    prisma.class.findUnique({
      where: { id: classId },
      include: { school: { select: { id: true, name: true, primaryColor: true, secondaryColor: true } } }
    }),
  ['public-class'],
  { revalidate: 300 }
)

const getCachedPublicSubjects = unstable_cache(
  async (classId: string) =>
    prisma.subject.findMany({
      where: {
        OR: [
          { scores: { some: { student: { classId } } } },
          { NotebookCheck: { some: { student: { classId } } } }
        ]
      },
      orderBy: { name: 'asc' }
    }),
  ['public-subjects'],
  { revalidate: 300 }
)

export default async function PublicSubjectLeaderboardPage({
  params,
  searchParams
}: {
  params: { classId: string, subjectId: string }
  searchParams?: { view?: string }
}) {
  const classData = await getCachedPublicClass(params.classId)

  if (!classData) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-card border border-border rounded-2xl p-8 text-center space-y-4 shadow-xl">
          <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto border border-red-500/20">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Leaderboard Not Found</h2>
          <p className="text-sm text-muted-foreground">
            The requested class leaderboard does not exist or the link is invalid.
          </p>
          <div className="pt-2">
            <Link href="/">
              <Button variant="outline" className="border-border">
                <Home className="w-4 h-4 mr-2" />
                Return to Home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const decodedSubject = decodeURIComponent(params.subjectId)
  
  let subjectData = null
  if (decodedSubject === 'overall') {
    subjectData = { id: 'overall', name: 'Overall' }
  } else {
    subjectData = await prisma.subject.findFirst({
      where: {
        schoolId: classData.schoolId,
        OR: [
          { id: decodedSubject },
          { name: { equals: decodedSubject, mode: 'insensitive' } }
        ]
      }
    })
  }

  if (!subjectData) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-card border border-border rounded-2xl p-8 text-center space-y-4 shadow-xl">
          <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto border border-red-500/20">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Subject Not Found</h2>
          <p className="text-sm text-muted-foreground">
            The requested subject could not be located for this class.
          </p>
          <div className="pt-2">
            <Link href={`/public/leaderboard/${classData.id}`}>
              <Button variant="outline" className="border-border">
                View Class Overview
              </Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const viewMode = searchParams?.view === 'copies' || searchParams?.view === 'notebooks' ? 'copies' : 'tests'

  // Apply school branding colors as CSS variables
  const primaryOklch = classData.school?.primaryColor ? hexToOklch(classData.school.primaryColor) : null
  const secondaryOklch = classData.school?.secondaryColor ? hexToOklch(classData.school.secondaryColor) : null
  const themeCssParts: string[] = []
  if (primaryOklch || secondaryOklch) {
    themeCssParts.push(':root {')
    if (primaryOklch) {
      themeCssParts.push(`--primary: ${primaryOklch.css}; --ring: ${primaryOklch.css}; --primary-foreground: ${primaryOklch.foregroundCss};`)
    }
    if (secondaryOklch) {
      themeCssParts.push(`--secondary: ${secondaryOklch.css}; --secondary-foreground: ${secondaryOklch.foregroundCss};`)
    }
    themeCssParts.push('}')
    themeCssParts.push('.dark {')
    if (primaryOklch) {
      themeCssParts.push(`--primary: ${primaryOklch.darkModeCss}; --ring: ${primaryOklch.darkModeCss}; --primary-foreground: ${primaryOklch.darkForegroundCss};`)
    }
    if (secondaryOklch) {
      themeCssParts.push(`--secondary: ${secondaryOklch.darkModeCss}; --secondary-foreground: ${secondaryOklch.darkForegroundCss};`)
    }
    themeCssParts.push('}')
  }
  const themeOverrideCss = themeCssParts.join('\n')

  // Find all subjects that have scores or notebooks for this class
  // To keep it simple, we just fetch all subjects that have EITHER scores OR notebooks for this class
  const subjects = await getCachedPublicSubjects(classData.id)

  // Ensure the current subject is included in the list of tabs (if it's not overall)
  if (subjectData.id !== 'overall' && !subjects.find(s => s.id === subjectData.id)) {
    subjects.push(subjectData as any)
    subjects.sort((a, b) => a.name.localeCompare(b.name))
  }

  return (
    <>
      {themeOverrideCss && (
        <style id="school-whitelabel-theme" dangerouslySetInnerHTML={{ __html: themeOverrideCss }} />
      )}
    <div className="min-h-screen bg-background text-foreground p-4 md:p-8 selection:bg-primary/30">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Public Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-card/60 border border-border/80 backdrop-blur-xl p-6 rounded-3xl shadow-xl">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
                <GraduationCap className="w-3.5 h-3.5" />
                {classData.school?.name || 'School'}
              </span>
              <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-xs py-0.5 px-2 flex items-center gap-1">
                <Globe className="w-3 h-3" />
                Public Access
              </Badge>
              <Badge variant="outline" className="bg-zinc-500/10 text-muted-foreground border-border text-xs py-0.5 px-2 flex items-center gap-1">
                <Lock className="w-3 h-3" />
                Read-Only
              </Badge>
            </div>

            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-primary">
              {classData.name} Leaderboard
            </h1>
            <p className="text-sm text-secondary font-medium">
              Official academic performance rankings & test score breakdowns
            </p>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
            <ShareLeaderboardModal
              classId={classData.id}
              className={classData.name}
              schoolName={classData.school?.name}
              buttonText="Share Link"
            />
            <Link href="/login">
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                <LogIn className="w-3.5 h-3.5 mr-1" />
                Staff Sign In
              </Button>
            </Link>
          </div>
        </header>

        <div className="space-y-6">
          {/* Top Level View Toggle (Tests vs Copies) */}
          <div className="flex p-1 bg-card/60 backdrop-blur-md border border-border rounded-xl w-full max-w-sm mx-auto shadow-sm">
            <Link 
              href={`/public/leaderboard/${classData.id}/${subjectData.id === 'overall' ? 'overall' : encodeURIComponent(subjectData.id)}?view=tests`}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold transition-all ${viewMode === 'tests' ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'}`}
            >
              <Trophy className="w-4 h-4" />
              Tests
            </Link>
            <Link 
              href={`/public/leaderboard/${classData.id}/${subjectData.id === 'overall' ? 'overall' : encodeURIComponent(subjectData.id)}?view=copies`}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold transition-all ${viewMode === 'copies' ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'}`}
            >
              <BookOpen className="w-4 h-4" />
              Copies
            </Link>
          </div>

          {/* Subject Navigation Tabs & Content */}
          <div className="overflow-x-auto pb-2 scrollbar-hide">
            <div className="flex gap-2 justify-center md:justify-start">
              <Link href={`/public/leaderboard/${classData.id}/overall?view=${viewMode}`}>
                <Button 
                  variant={subjectData.id === 'overall' ? "default" : "outline"}
                  className={`whitespace-nowrap rounded-xl transition-all ${
                    subjectData.id === 'overall'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-foreground border-transparent shadow-md' 
                      : 'bg-card border-border text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Overall
                </Button>
              </Link>
              {subjects.map((sub) => {
                const isActive = subjectData.id === sub.id
                return (
                  <Link 
                    key={sub.id} 
                    href={`/public/leaderboard/${classData.id}/${encodeURIComponent(sub.id)}?view=${viewMode}`}
                  >
                    <Button 
                      variant={isActive ? "default" : "outline"}
                      className={`whitespace-nowrap rounded-xl transition-all ${
                        isActive 
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-foreground border-transparent shadow-md' 
                          : 'bg-card border-border text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {sub.name}
                    </Button>
                  </Link>
                )
              })}
              <Link href={`/public/leaderboard/${classData.id}/materials`}>
                <Button 
                  variant="outline"
                  className="whitespace-nowrap rounded-xl transition-all bg-card border-border text-muted-foreground hover:text-foreground"
                >
                  Resources
                </Button>
              </Link>
              <Link href={`/public/leaderboard/${classData.id}/syllabus`}>
                <Button 
                  variant="outline"
                  className="whitespace-nowrap rounded-xl transition-all bg-card border-border text-muted-foreground hover:text-foreground"
                >
                  Syllabus
                </Button>
              </Link>
            </div>
          </div>

          <Suspense fallback={
            <div className="h-64 flex flex-col items-center justify-center text-muted-foreground gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              <p className="text-sm animate-pulse">Loading real-time rankings...</p>
            </div>
          }>
            {viewMode === 'tests' ? (
              subjectData.id === 'overall' ? (
                <OverallLeaderboardContent 
                  classId={classData.id} 
                  availableSubjects={subjects as any}
                  isReadOnly={true}
                />
              ) : (
                <LeaderboardContent 
                  classId={classData.id} 
                  subjectId={subjectData.id} 
                  availableSubjects={subjects as any} 
                  isReadOnly={true}
                />
              )
            ) : (
              <NotebookLeaderboardContent 
                classId={classData.id}
                subjectId={subjectData.id}
                availableSubjects={subjects as any}
                isReadOnly={true}
              />
            )}
          </Suspense>
        </div>

        {/* Footer info */}
        <footer className="pt-8 pb-12 text-center text-xs text-muted-foreground border-t border-border/40">
          <p>This is a read-only public view provided by {classData.school?.name || 'the school'} for students and parents.</p>
        </footer>
      </div>
    </div>
    </>
  )
}
