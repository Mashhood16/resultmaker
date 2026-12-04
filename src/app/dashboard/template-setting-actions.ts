'use server'

import prisma from '@/lib/prisma'
import { auth } from '@/auth'
import { revalidatePath } from 'next/cache'
import { TemplateType, TEMPLATE_DEFINITIONS, getSchoolMessageTemplates } from '@/lib/message-templates'

export async function updateSchoolSenderNameAction(senderName: string) {
  const session = await auth()
  if (!session?.user) {
    return { success: false, error: 'Unauthorized: Authentication required.' }
  }

  const role = session.user.role
  if (role !== 'school' && role !== 'admin') {
    return { success: false, error: 'Only school administrators can update the school sender name.' }
  }

  const schoolId = role === 'school' ? session.user.id : session.user.schoolId
  if (!schoolId) {
    return { success: false, error: 'No school associated with this account.' }
  }

  const trimmed = typeof senderName === 'string' ? senderName.trim() : ''
  if (trimmed.length > 100) {
    return { success: false, error: 'Sender name must not exceed 100 characters.' }
  }

  try {
    await prisma.school.update({
      where: { id: schoolId },
      data: { senderName: trimmed || null }
    })
    revalidatePath('/dashboard/uploads')
    revalidatePath('/dashboard/templates')
    return { success: true, message: 'WhatsApp sender name updated.' }
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update sender name.' }
  }
}

export async function saveMessageTemplateAction(type: TemplateType, content: string) {
  const session = await auth()
  if (!session?.user) {
    return { success: false, error: 'Unauthorized: Authentication required.' }
  }

  const role = session.user.role
  if (role !== 'school' && role !== 'teacher' && role !== 'admin') {
    return { success: false, error: 'Forbidden: You do not have permission to edit message templates.' }
  }

  const schoolId = role === 'school' ? session.user.id : session.user.schoolId
  if (!schoolId) {
    return { success: false, error: 'No school associated with this account.' }
  }

  if (!type || !(type in TEMPLATE_DEFINITIONS)) {
    return { success: false, error: 'Invalid template type.' }
  }

  if (typeof content !== 'string' || !content.trim()) {
    return { success: false, error: 'Template content cannot be empty.' }
  }

  try {
    await prisma.messageTemplate.upsert({
      where: {
        schoolId_type: {
          schoolId,
          type
        }
      },
      update: {
        content: content.trim()
      },
      create: {
        schoolId,
        type,
        content: content.trim()
      }
    })

    revalidatePath('/dashboard/uploads')
    revalidatePath('/dashboard/templates')
    return { success: true, message: `"${TEMPLATE_DEFINITIONS[type].title}" template updated successfully.` }
  } catch (error: any) {
    console.error('Save template error:', error)
    return { success: false, error: error.message || 'Failed to save template.' }
  }
}

export async function resetMessageTemplateAction(type: TemplateType) {
  const session = await auth()
  if (!session?.user) {
    return { success: false, error: 'Unauthorized: Authentication required.' }
  }

  const role = session.user.role
  if (role !== 'school' && role !== 'teacher' && role !== 'admin') {
    return { success: false, error: 'Forbidden: You do not have permission to reset message templates.' }
  }

  const schoolId = role === 'school' ? session.user.id : session.user.schoolId
  if (!schoolId) {
    return { success: false, error: 'No school associated with this account.' }
  }

  try {
    await prisma.messageTemplate.deleteMany({
      where: {
        schoolId,
        type
      }
    })

    revalidatePath('/dashboard/uploads')
    revalidatePath('/dashboard/templates')
    return { success: true, message: `"${TEMPLATE_DEFINITIONS[type].title}" reset to default.` }
  } catch (error: any) {
    console.error('Reset template error:', error)
    return { success: false, error: error.message || 'Failed to reset template.' }
  }
}

export async function resetAllMessageTemplatesAction() {
  const session = await auth()
  if (!session?.user) {
    return { success: false, error: 'Unauthorized: Authentication required.' }
  }

  const role = session.user.role
  if (role !== 'school' && role !== 'teacher' && role !== 'admin') {
    return { success: false, error: 'Forbidden: You do not have permission to reset message templates.' }
  }

  const schoolId = role === 'school' ? session.user.id : session.user.schoolId
  if (!schoolId) {
    return { success: false, error: 'No school associated with this account.' }
  }

  try {
    await prisma.messageTemplate.deleteMany({
      where: { schoolId }
    })

    revalidatePath('/dashboard/uploads')
    revalidatePath('/dashboard/templates')
    return { success: true, message: 'All message templates have been reset to system defaults.' }
  } catch (error: any) {
    console.error('Reset all templates error:', error)
    return { success: false, error: error.message || 'Failed to reset all templates.' }
  }
}
