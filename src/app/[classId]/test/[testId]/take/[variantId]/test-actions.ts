'use server'

import prisma from '@/lib/prisma'
import { sanitizeHtmlServer } from '@/lib/sanitize-server'
import { cookies } from 'next/headers'

async function verifyAttemptAccess(attemptId: string) {
  const attempt = await prisma.testAttempt.findUnique({
    where: { id: attemptId }
  })

  if (!attempt) {
    throw new Error('Attempt not found')
  }

  if (attempt.status === 'SUBMITTED' || attempt.status === 'GRADED') {
    throw new Error('Test has already been submitted and cannot be modified.')
  }

  const cookieStore = cookies()
  const deviceSessionKey = `test_device_lock_${attempt.testId}`
  const deviceStudentId = cookieStore.get(deviceSessionKey)?.value

  if (!deviceStudentId || deviceStudentId !== attempt.studentId) {
    throw new Error('Forbidden: Invalid or missing device session for this test attempt.')
  }

  return attempt
}

export async function autosaveAttempt(attemptId: string, answers: string) {
  if (typeof answers !== 'string' || answers.length > 500 * 1024) {
    throw new Error('Payload too large: answers cannot exceed 500KB.')
  }
  await verifyAttemptAccess(attemptId)
  const sanitizedAnswers = sanitizeHtmlServer(answers)

  await prisma.testAttempt.update({
    where: { id: attemptId },
    data: { answers: sanitizedAnswers }
  })
}

export async function submitAttempt(attemptId: string, answers: string) {
  if (typeof answers !== 'string' || answers.length > 500 * 1024) {
    throw new Error('Payload too large: answers cannot exceed 500KB.')
  }
  await verifyAttemptAccess(attemptId)
  const sanitizedAnswers = sanitizeHtmlServer(answers)

  await prisma.testAttempt.update({
    where: { id: attemptId },
    data: { 
      answers: sanitizedAnswers,
      status: 'SUBMITTED' 
    }
  })
}
