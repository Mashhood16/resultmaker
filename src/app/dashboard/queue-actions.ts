'use server'

import prisma from '@/lib/prisma'
import { auth } from '@/auth'
import { dispatchFallbackForQueueItem, processFailedWhatsAppFallbacks } from '@/lib/notifications'
import { revalidatePath } from 'next/cache'

async function getSchoolContext() {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const role = session.user.role
  if (role !== 'school' && role !== 'teacher' && role !== 'admin') throw new Error('Forbidden')
  const schoolId = role === 'school' ? session.user.id : session.user.schoolId
  if (!schoolId && role !== 'admin') throw new Error('School context missing')
  return { session, role, schoolId: schoolId as string }
}

async function queueItemSchoolId(id: string): Promise<string | null> {
  const item = await prisma.whatsAppQueue.findUnique({
    where: { id },
    include: { student: { include: { class: { select: { schoolId: true } } } } },
  })
  return item?.student?.class?.schoolId ?? null
}

export async function deleteQueueItem(id: string) {
  const { session, role, schoolId } = await getSchoolContext()
  if (!id || typeof id !== 'string' || id.length > 100) {
    return { success: false, error: 'Invalid queue item ID.' }
  }

  try {
    if (role !== 'admin') {
      const itemSchoolId = await queueItemSchoolId(id)
      // Items without a student can only be managed by their creator (accountId).
      if (itemSchoolId === null) {
        const item = await prisma.whatsAppQueue.findUnique({ where: { id }, select: { accountId: true } })
        if (!item || item.accountId !== session.user.id) {
          return { success: false, error: 'Forbidden' }
        }
      } else if (itemSchoolId !== schoolId) {
        return { success: false, error: 'Forbidden' }
      }
    }

    await prisma.whatsAppQueue.delete({ where: { id } })
    revalidatePath('/dashboard/uploads')
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function clearQueue(status?: 'PENDING' | 'SENT' | 'FAILED') {
  const { session, role, schoolId } = await getSchoolContext()

  try {
    if (role === 'admin') {
      if (status) {
        await prisma.whatsAppQueue.deleteMany({ where: { status } })
      } else {
        await prisma.whatsAppQueue.deleteMany({})
      }
    } else {
      const where: any = {
        student: { class: { schoolId } },
      }
      if (status) where.status = status
      await prisma.whatsAppQueue.deleteMany({ where })
    }
    revalidatePath('/dashboard/uploads')
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function updateQueueMessage(id: string, message: string, phone: string) {
  const { session, role, schoolId } = await getSchoolContext()
  if (!id || typeof id !== 'string' || id.length > 100) {
    return { success: false, error: 'Invalid queue item ID.' }
  }

  try {
    if (role !== 'admin') {
      const itemSchoolId = await queueItemSchoolId(id)
      if (itemSchoolId === null) {
        const item = await prisma.whatsAppQueue.findUnique({ where: { id }, select: { accountId: true } })
        if (!item || item.accountId !== session.user.id) {
          return { success: false, error: 'Forbidden' }
        }
      } else if (itemSchoolId !== schoolId) {
        return { success: false, error: 'Forbidden' }
      }
    }

    await prisma.whatsAppQueue.update({
      where: { id },
      data: { message, phone, status: 'PENDING' },
    })
    revalidatePath('/dashboard/uploads')
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function triggerItemFallbackAction(id: string) {
  const { session, role, schoolId } = await getSchoolContext()
  if (!id || typeof id !== 'string' || id.length > 100) {
    return { success: false, error: 'Invalid queue item ID.' }
  }

  if (role !== 'admin') {
    const itemSchoolId = await queueItemSchoolId(id)
    if (itemSchoolId !== null && itemSchoolId !== schoolId) {
      return { success: false, error: 'Forbidden' }
    }
    if (itemSchoolId === null) {
      const item = await prisma.whatsAppQueue.findUnique({ where: { id }, select: { accountId: true } })
      if (!item || item.accountId !== session.user.id) {
        return { success: false, error: 'Forbidden' }
      }
    }
  }

  const res = await dispatchFallbackForQueueItem(id)
  revalidatePath('/dashboard/uploads')
  return { success: res.ok, channel: res.channel, error: res.error }
}

export async function triggerBatchFallbackAction() {
  const { role } = await getSchoolContext()
  if (role !== 'admin') {
    return { success: false, error: 'Forbidden: batch fallback is restricted.' }
  }
  const summary = await processFailedWhatsAppFallbacks(25)
  revalidatePath('/dashboard/uploads')
  return { success: true, ...summary }
}