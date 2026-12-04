'use server'

import prisma from '@/lib/prisma'
import { auth } from '@/auth'
import { dispatchFallbackForQueueItem, processFailedWhatsAppFallbacks } from '@/lib/notifications'
import { revalidatePath } from 'next/cache'

export async function deleteQueueItem(id: string) {
  const session = await auth()
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' }
  }

  try {
    await prisma.whatsAppQueue.delete({
      where: { id }
    })
    revalidatePath('/dashboard/uploads')
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function clearQueue(status?: 'PENDING' | 'SENT' | 'FAILED') {
  const session = await auth()
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' }
  }

  try {
    if (status) {
      await prisma.whatsAppQueue.deleteMany({
        where: { status }
      })
    } else {
      await prisma.whatsAppQueue.deleteMany({})
    }
    revalidatePath('/dashboard/uploads')
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function updateQueueMessage(id: string, message: string, phone: string) {
  const session = await auth()
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' }
  }

  try {
    await prisma.whatsAppQueue.update({
      where: { id },
      data: { message, phone, status: 'PENDING' }
    })
    revalidatePath('/dashboard/uploads')
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function triggerItemFallbackAction(id: string) {
  const session = await auth()
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' }
  }

  const res = await dispatchFallbackForQueueItem(id)
  revalidatePath('/dashboard/uploads')
  return { success: res.ok, channel: res.channel, error: res.error }
}

export async function triggerBatchFallbackAction() {
  const session = await auth()
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' }
  }

  const summary = await processFailedWhatsAppFallbacks(25)
  revalidatePath('/dashboard/uploads')
  return { success: true, ...summary }
}
