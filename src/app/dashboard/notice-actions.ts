'use server'

import prisma from '@/lib/prisma'
import { auth } from '@/auth'
import { logAudit } from '@/lib/audit'
import { revalidatePath } from 'next/cache'
import { requireSchoolOrTeacherAccess } from './auth-utils'
import { extractPhoneNumbers } from '@/lib/phone-utils'
import { translateToUrdu } from '@/lib/translate'
import { formatNoticeTemplate } from '@/lib/notice-reasons'
import { getSchoolMessageTemplates, formatMessageTemplate, resolveMessageSenderName } from '@/lib/message-templates'

export async function sendParentNoticeAction(data: {
  classId: string
  studentIds: string[]
  reasonId: string
  customMessage: string
  includeFooter?: boolean
  senderMode?: 'personal' | 'school'
}) {
  const session = await auth()
  if (!session?.user) {
    return { success: false, error: 'Unauthorized: Authentication required.' }
  }

  const role = session.user.role
  if (role !== 'school' && role !== 'teacher' && role !== 'admin') {
    return { success: false, error: 'Forbidden: Access denied.' }
  }

  if (!data.classId) {
    return { success: false, error: 'Please select a class.' }
  }

  if (!Array.isArray(data.studentIds) || data.studentIds.length === 0) {
    return { success: false, error: 'Please select at least one student.' }
  }

  if (!data.customMessage || !data.customMessage.trim()) {
    return { success: false, error: 'Message content cannot be empty.' }
  }

  try {
    const schoolIdFromSession = (session.user.role === 'school' ? session.user.id : session.user.schoolId) as string
    const classRecord = await prisma.class.findUnique({
      where: { id: data.classId }
    })
    if (!classRecord || (schoolIdFromSession && classRecord.schoolId !== schoolIdFromSession)) {
      return { success: false, error: 'Class not found.' }
    }

    const authRes = await requireSchoolOrTeacherAccess(classRecord.name, data.classId)
    const schoolId = authRes.schoolId as string
    const accountId = session.user.id
    const senderName = await resolveMessageSenderName({
      schoolId,
      userId: session.user.id,
      role: session.user.role,
      userName: session.user.name,
      senderMode: data.senderMode,
    })

    const students = await prisma.student.findMany({
      where: {
        id: { in: data.studentIds },
        classId: data.classId,
        class: { schoolId }
      }
    })

    if (students.length === 0) {
      return { success: false, error: 'No matching students found in this class.' }
    }

    const messageTemplates = await getSchoolMessageTemplates(schoolId)
    const todayFormatted = new Date().toLocaleDateString('en-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })

    let messagesQueued = 0
    let studentsWithoutPhone = 0

    await prisma.$transaction(async (tx) => {
      for (const student of students) {
        let studentUrduName = student.urduName
        if (!studentUrduName) {
          studentUrduName = await translateToUrdu(student.name)
          await tx.student.update({
            where: { id: student.id },
            data: { urduName: studentUrduName }
          })
        }

        const templateVars = {
          studentName: student.name,
          studentUrduName: studentUrduName,
          className: classRecord.name,
          schoolName: senderName,
          date: todayFormatted
        }

        let finalMessage = formatNoticeTemplate(data.customMessage.trim(), templateVars)

        if (data.includeFooter !== false) {
          const footer = formatMessageTemplate(messageTemplates.MESSAGE_FOOTER, {
            schoolName: senderName
          })
          if (footer && footer.trim() && !finalMessage.trimEnd().endsWith(footer.trim())) {
            finalMessage += `\n\n${footer.trim()}`
          }
        }

        const phoneNumbers = extractPhoneNumbers(student.fatherPhone)
        if (phoneNumbers.length === 0) {
          studentsWithoutPhone++
          continue
        }

        for (const phone of phoneNumbers) {
          await tx.whatsAppQueue.create({
            data: {
              studentId: student.id,
              phone,
              message: finalMessage,
              status: 'PENDING',
              accountId: accountId
            }
          })
          messagesQueued++
        }
      }
    }, {
      maxWait: 10000,
      timeout: 60000
    })

    await logAudit({
      schoolId,
      actorId: session.user.id,
      actorName: session.user.name || session.user.username || 'Staff',
      actorRole: role,
      action: 'WHATSAPP_QUEUE',
      entityType: 'WhatsAppQueue',
      entityId: data.classId,
      summary: `Queued ${messagesQueued} parent notice WhatsApp messages (${data.reasonId}) for ${students.length} students`,
      metadata: { classId: data.classId, reasonId: data.reasonId, messagesQueued, studentsCount: students.length }
    })

    revalidatePath('/dashboard/uploads')

    let responseMsg = `Successfully queued ${messagesQueued} WhatsApp message${messagesQueued === 1 ? '' : 's'} for ${students.length} student${students.length === 1 ? '' : 's'}.`
    if (studentsWithoutPhone > 0) {
      responseMsg += ` (${studentsWithoutPhone} student${studentsWithoutPhone === 1 ? '' : 's'} had no parent phone number on file).`
    }

    return {
      success: true,
      message: responseMsg,
      messagesQueued,
      studentsCount: students.length
    }
  } catch (error: any) {
    console.error('Send parent notice error:', error)
    return { success: false, error: error.message || 'Failed to send notices.' }
  }
}
