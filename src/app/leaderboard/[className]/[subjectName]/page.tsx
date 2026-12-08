import prisma from '@/lib/prisma'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { Home, Trophy, BookOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LeaderboardContent } from '../../../[classId]/leaderboard-content'
import { OverallLeaderboardContent } from '../../../[classId]/overall-leaderboard-content'
import { NotebookLeaderboardContent } from '../../../[classId]/notebook-leaderboard-content'
import { ShareLeaderboardModal } from '@/components/share-leaderboard-modal'
import { Suspense } from 'react'
import { auth } from '@/auth'

export const dynamic = 'force-dynamic'

export default async function ClassLeaderboardPage({
  params,
  searchParams
}: {
  params: { className: string, subjectName: string }
  searchParams?: { view?: string }
}) {
  const session = await auth()
  
  if (!session?.user) {
    redirect('/login?callbackUrl=' + encodeURIComponent(`/leaderboard/${params.className}/${params.subjectName}`))
  }

  if (session.user.role === 'admin') {
    redirect('/admin')
  }

  // Lookup the class for the currently logged in school
  const decodedClassName = decodeURIComponent(params.className)
  const decodedSubjectName = decodeURIComponent(params.subjectName)
  const isOverall = decodedSubjectName.toLowerCase() === 'overall'
  
  const schoolId = session.user.role === 'school' ? session.user.id : session.user.schoolId

  if (!schoolId) {
    return <div className="p-8 text-center text-red-500">Error: School context missing for this user.</div>
  }

  const classData = await prisma.class.findFirst({
    where: { 
      schoolId: schoolId,
      name: { equals: decodedClassName, mode: 'insensitive' }
    }
  })

  if (!classData) return <div className="p-8 text-center text-red-500">Class &quot;{decodedClassName}&quot; not found for your school.</div>

  // Prevent teachers/students from viewing classes they don't have access to
  if ((session.user.role === 'teacher' || session.user.role === 'student') && 
      !session.user.classIds?.includes(classData.id)) {
    redirect('/dashboard')
  }

  const viewMode = searchParams?.view === 'copies' || searchParams?.view === 'notebooks' ? 'copies' : 'tests'

  // Find other subjects that have scores or copy checks for this class, so we can show the navigation tabs
  const subjects = await prisma.subject.findMany({
    where: {
      OR: [
        {
          scores: {
            some: {
              student: {
                classId: classData.id
              }
            }
          }
        },
        {
          NotebookCheck: {
            some: {
              student: {
                classId: classData.id
              }
            }
          }
        }
      ]
    },
    orderBy: { name: 'asc' }
  })

  // Find the subject if not overall
  let subjectData = null
  if (!isOverall) {
    subjectData = await prisma.subject.findFirst({
      where: {
        schoolId: schoolId,
        name: { equals: decodedSubjectName, mode: 'insensitive' }
      }
    })

    if (!subjectData) return <div className="p-8 text-center text-red-500">Subject &quot;{decodedSubjectName}&quot; not found.</div>

    // Ensure the current subject is in the list of tabs, even if it has no scores yet
    if (!subjects.find(s => s.id === subjectData!.id)) {
      subjects.push(subjectData)
      subjects.sort((a, b) => a.name.localeCompare(b.name))
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="space-y-1 text-center md:text-left">
            <h1 className="text-3xl md:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">
              {classData.name} Leaderboard
            </h1>
            <p className="text-secondary font-medium">Real-time academic performance rankings</p>
          </div>
          <div className="flex items-center gap-3">
            <ShareLeaderboardModal
              classId={classData.id}
              className={classData.name}
              buttonText="Share Public Link"
            />
            <Link href="/dashboard">
              <Button variant="outline" className="border-border bg-card text-foreground hover:bg-accent">
                <Home className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
            </Link>
          </div>
        </header>

        <div className="space-y-6">
          {/* Top Level View Toggle (Tests vs Copies) */}
          <div className="flex p-1 bg-card/60 backdrop-blur-md border border-border rounded-xl w-full max-w-sm mx-auto shadow-sm">
            <Link 
              href={`/leaderboard/${encodeURIComponent(classData.name)}/${encodeURIComponent(params.subjectName)}?view=tests`}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold transition-all ${viewMode === 'tests' ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'}`}
            >
              <Trophy className="w-4 h-4" />
              Tests
            </Link>
            <Link 
              href={`/leaderboard/${encodeURIComponent(classData.name)}/${encodeURIComponent(params.subjectName)}?view=copies`}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold transition-all ${viewMode === 'copies' ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'}`}
            >
              <BookOpen className="w-4 h-4" />
              Copies
            </Link>
          </div>

          {/* Subject Navigation Tabs */}
          <div className="overflow-x-auto pb-2 scrollbar-hide">
            <div className="flex gap-2 justify-center md:justify-start">
              <Link href={`/leaderboard/${encodeURIComponent(classData.name)}/Overall?view=${viewMode}`}>
                <Button 
                  variant={isOverall ? "default" : "outline"}
                  className={`whitespace-nowrap ${isOverall ? 'bg-emerald-600 hover:bg-emerald-700 text-foreground border-transparent' : 'bg-card border-border text-muted-foreground hover:text-foreground'}`}
                >
                  Overall
                </Button>
              </Link>
              {subjects.map((sub) => (
                <Link key={sub.id} href={`/leaderboard/${encodeURIComponent(classData.name)}/${encodeURIComponent(sub.name)}?view=${viewMode}`}>
                  <Button 
                    variant={!isOverall && subjectData?.id === sub.id ? "default" : "outline"}
                    className={`whitespace-nowrap ${!isOverall && subjectData?.id === sub.id ? 'bg-emerald-600 hover:bg-emerald-700 text-foreground border-transparent' : 'bg-card border-border text-muted-foreground hover:text-foreground'}`}
                  >
                    {sub.name}
                  </Button>
                </Link>
              ))}
            </div>
          </div>

          <Suspense fallback={<div className="h-64 flex items-center justify-center text-muted-foreground animate-pulse">Loading rankings...</div>}>
            {viewMode === 'tests' ? (
              isOverall ? (
                <OverallLeaderboardContent classId={classData.id} availableSubjects={subjects} />
              ) : (
                <LeaderboardContent classId={classData.id} subjectId={subjectData!.id} availableSubjects={subjects} />
              )
            ) : (
              <NotebookLeaderboardContent 
                classId={classData.id} 
                subjectId={isOverall ? 'overall' : subjectData!.id} 
                availableSubjects={subjects as any} 
              />
            )}
          </Suspense>
        </div>
      </div>
    </div>
  )
}
