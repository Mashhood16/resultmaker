import prisma from "@/lib/prisma"
import { AnalyticsClient } from "./analytics-client"
import { unstable_cache } from "next/cache"

const getCachedAnalytics = unstable_cache(
  async (key: string) => {
    const classIds = key.split(',')
    const classesData = await prisma.class.findMany({
      where: { id: { in: classIds } },
      select: { id: true, name: true },
      orderBy: { name: 'asc' }
    })

    const recentScores = await prisma.score.findMany({
      where: { student: { classId: { in: classIds } } },
      select: {
        testName: true,
        percentage: true,
        createdAt: true,
        subject: { select: { name: true } },
        student: { select: { classId: true, class: { select: { name: true } } } }
      },
      orderBy: { createdAt: 'asc' },
      take: 5000
    })

    const formatted = recentScores.map(score => ({
      testName: score.testName,
      percentage: score.percentage,
      createdAt: score.createdAt.toISOString(),
      subjectName: score.subject.name,
      classId: score.student.classId,
      className: score.student.class.name
    }))

    return { classesData, formatted }
  },
  ['analytics-section'],
  { revalidate: 300, tags: ['analytics'] }
)

export async function AnalyticsSection({ classIds }: { classIds: string[] }) {
  if (classIds.length === 0) return null

  const { classesData, formatted } = await getCachedAnalytics(classIds.slice().sort().join(','))

  const formattedScores = formatted.map(s => ({
    testName: s.testName,
    percentage: s.percentage,
    createdAt: new Date(s.createdAt),
    subjectName: s.subjectName,
    classId: s.classId,
    className: s.className
  }))

  return <AnalyticsClient scores={formattedScores} classes={classesData} />
}
