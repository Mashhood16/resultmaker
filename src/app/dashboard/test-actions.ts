'use server'

import prisma from '@/lib/prisma'
import { auth } from '@/auth'
import { logAudit } from '@/lib/audit'
import { revalidatePath, revalidateTag } from 'next/cache'

export async function getTestsAction() {
  const session = await auth()
  if (!session?.user) return { success: false, error: 'Unauthorized' }
  const role = session.user.role
  const schoolId = role === 'school' ? session.user.id : session.user.schoolId
  if (!schoolId) return { success: false, error: 'Unauthorized' }

  try {
    const scores = await prisma.score.findMany({
      where: {
        student: { 
          class: { 
            schoolId,
            ...(role === 'teacher' ? { id: { in: session.user.classIds || [] } } : {})
          } 
        }
      },
      select: {
        testName: true,
        subject: { select: { id: true, name: true } },
        student: { select: { classId: true, class: { select: { name: true } } } }
      }
    })

    const testMap = new Map<string, any>()
    scores.forEach(s => {
      const key = `${s.student.classId}-${s.subject.id}-${s.testName}`
      if (!testMap.has(key)) {
        testMap.set(key, {
          id: key,
          testName: s.testName,
          subjectId: s.subject.id,
          subjectName: s.subject.name,
          classId: s.student.classId,
          className: s.student.class.name,
        })
      }
    })

    return { success: true, tests: Array.from(testMap.values()) }
  } catch (e) {
    console.error(e)
    return { success: false, error: 'Failed to fetch tests.' }
  }
}

export async function deleteTestAction(classId: string, subjectId: string, testName: string) {
  const session = await auth()
  const schoolId = session?.user?.id
  if (!schoolId || session?.user?.role !== 'school') {
    return { success: false, error: 'Unauthorized' }
  }

  try {
    const result = await prisma.score.deleteMany({
      where: {
        testName,
        subjectId,
        student: {
          classId,
          class: { schoolId }
        }
      }
    })

    await logAudit({
      schoolId,
      actorId: session.user.id,
      actorName: session.user.name || session.user.username || 'School',
      actorRole: session.user.role,
      action: 'SCORE_DELETE',
      entityType: 'Score',
      entityId: `${classId}:${subjectId}:${testName}`,
      summary: `Deleted ${result.count} scores for test "${testName}"`,
      metadata: { classId, subjectId, testName, deletedCount: result.count }
    })
    
    revalidatePath('/')
    revalidatePath('/dashboard')
    revalidatePath(`/${classId}`)
    revalidateTag('leaderboard')
    return { success: true, message: `Successfully deleted ${result.count} scores.` }
  } catch (e) {
    console.error(e)
    return { success: false, error: 'Failed to delete test.' }
  }
}
