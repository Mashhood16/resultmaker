'use server'

import * as xlsx from 'xlsx'
import { z } from 'zod'
import prisma from '@/lib/prisma'
import { translateToUrdu } from '@/lib/translate'
import { auth } from '@/auth'
import { revalidatePath } from 'next/cache'
import { requireSchoolOrTeacherAccess } from './auth-utils'
import { extractPhoneNumbers } from '@/lib/phone-utils'
import { compareRollNumbers } from '@/lib/sort-utils'
import { getSchoolMessageTemplates, formatMessageTemplate, resolveMessageSenderName } from '@/lib/message-templates'

function findKey(row: Record<string, any>, possibleKeys: string[]) {
  const keys = Object.keys(row)
  return keys.find(k => possibleKeys.some(pk => k.includes(pk)))
}

function normalizeDateRange(dateStr: string) {
  const base = new Date(dateStr)
  const startOfDay = new Date(base)
  startOfDay.setUTCHours(0, 0, 0, 0)
  const endOfDay = new Date(base)
  endOfDay.setUTCHours(23, 59, 59, 999)
  return { startOfDay, endOfDay, targetDate: startOfDay }
}

function parseMissingChapters(raw: string | null | undefined): { count: number, text: string } | null {
  if (!raw || !raw.trim()) return null
  const cleaned = raw.trim()
  
  // Extract parts separated by commas, ampersands, slashes, or 'and' / 'aur'
  const parts = cleaned.split(/[,/&+]|\band\b|\baur\b/i).map(p => p.trim()).filter(Boolean)
  const count = parts.length > 0 ? parts.length : 1
  
  // Format display text: if not already starting with "Ch" or "Chapter", prefix with "Ch"
  let displayText = cleaned
  if (!/^(ch|chapter|sabaq|unit|baab)\b/i.test(cleaned)) {
    displayText = `Ch ${cleaned}`
  }
  
  return {
    count,
    text: displayText
  }
}

function buildIncompleteMessage({
  template,
  studentName,
  className,
  subjectName,
  studentUrduName,
  subjectUrduName,
  missingChapters,
  schoolName,
  checkDate
}: {
  template?: string
  studentName: string
  className: string
  subjectName: string
  studentUrduName: string
  subjectUrduName: string
  missingChapters?: string | null
  schoolName?: string
  checkDate?: string
}): string {
  const missingInfo = parseMissingChapters(missingChapters)
  const missingCount = missingInfo ? String(missingInfo.count) : '1'
  const chapterWordRoman = missingInfo && missingInfo.count === 1 ? 'chapter' : 'chapters'
  const chapterWordUrdu = missingInfo && missingInfo.count === 1 ? 'سبق' : 'اسباق'
  const missingText = missingInfo ? missingInfo.text : ''

  if (template) {
    return formatMessageTemplate(template, {
      studentName,
      studentUrduName,
      className,
      subjectName,
      subjectUrduName,
      missingChapters: missingText,
      missingCount,
      chapterWord: chapterWordRoman,
      chapterWordUrdu: chapterWordUrdu,
      schoolName: schoolName || '',
      checkDate: checkDate || ''
    })
  }

  if (missingInfo) {
    return `Assalam o Alaikum! Aap ke bache ${studentName} (Class ${className}) ki ${subjectName} ki copy namukammal (incomplete) hai. Is mein ${missingInfo.count} ${chapterWordRoman} (${missingInfo.text}) ka kaam baqi hai. Barae meharbani is par tawajah dein aur bache ka kaam mukammal karwayen.\n\nالسلام علیکم! آپ کے بچے ${studentUrduName} کی ${subjectUrduName} کی کاپی نامکمل ہے۔ اس میں ${missingInfo.count} ${chapterWordUrdu} (${missingInfo.text}) کا کام باقی ہے۔ براہ مہربانی اس پر توجہ دیں اور بچے کا کام مکمل کروائیں۔`
  }

  return `Assalam o Alaikum! Aap ke bache ${studentName} (Class ${className}) ki ${subjectName} ki copy namukammal (incomplete) hai. Barae meharbani is par tawajah dein aur bache ka kaam mukammal karwayen.\n\nالسلام علیکم! آپ کے بچے ${studentUrduName} کی ${subjectUrduName} کی کاپی نامکمل ہے۔ براہ مہربانی اس پر توجہ دیں اور بچے کا کام مکمل کروائیں۔`
}

export async function uploadCopyCheckingAction(formData: FormData) {
  const className = formData.get('className') as string | null
  const subjectName = formData.get('subjectName') as string | null
  const checkDate = formData.get('checkDate') as string | null
  const file = formData.get('file') as File | null

  if (!file || !className || !subjectName || !checkDate) {
    return { success: false, error: 'Missing required fields' }
  }

  let schoolId: string
  let accountId: string | null = null
  let senderName = 'School Administration'
  const senderMode = (formData.get('senderMode') as string | null) || 'personal'
  try {
    const authRes = await requireSchoolOrTeacherAccess(className, undefined, subjectName)
    schoolId = authRes.schoolId as string
    accountId = authRes.session.user.id
    senderName = await resolveMessageSenderName({
      schoolId,
      userId: authRes.session.user.id,
      role: authRes.session.user.role,
      userName: authRes.session.user.name,
      senderMode,
    })
  } catch (e: any) {
    return { success: false, error: e.message }
  }

  const messageTemplates = await getSchoolMessageTemplates(schoolId)

  if (file.size > 10 * 1024 * 1024) {
    return { success: false, error: 'File size exceeds 10MB limit' }
  }

  try {
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const workbook = xlsx.read(buffer, { type: 'buffer' })
    const sheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[sheetName]
    
    const rawData = xlsx.utils.sheet_to_json(worksheet, { blankrows: false })
    
    const validatedData: any[] = []
    const DANGEROUS_KEYS = ['__proto__', 'constructor', 'prototype']

    for (const rawRow of rawData as any[]) {
      const row: Record<string, any> = Object.create(null)
      for (const [key, value] of Object.entries(rawRow)) {
        const cleanKey = key.toLowerCase().trim()
        if (DANGEROUS_KEYS.includes(cleanKey)) continue
        row[cleanKey] = value
      }

      const nameKey = findKey(row, ['name', 'student'])
      const rollNoKey = findKey(row, ['roll no', 'r.no', 'roll number'])
      const statusKey = findKey(row, ['status', 'copy', 'check'])
      const missingKey = findKey(row, ['missing', 'chapter', 'ch', 'sabaq', 'remarks', 'incomplete'])

      const name = nameKey ? String(row[nameKey]).trim() : undefined
      const rollNumber = rollNoKey ? String(row[rollNoKey]).trim() : ''
      const statusRaw = statusKey ? String(row[statusKey]).trim().toUpperCase() : ''
      const missingChaptersRaw = missingKey && row[missingKey] !== undefined ? String(row[missingKey]).trim() : ''
      
      let status: 'C' | 'I' | 'A' | 'N' | null = null
      if (statusRaw === 'C' || statusRaw === 'COMPLETE') status = 'C'
      if (statusRaw === 'I' || statusRaw === 'INCOMPLETE') status = 'I'
      if (statusRaw === 'A' || statusRaw === 'ABSENT') status = 'A'
      if (statusRaw === 'N' || statusRaw === 'NOT BROUGHT' || statusRaw === 'NOT') status = 'N'

      if (name && status) {
        let finalStatus: string = status
        if (status === 'I' && missingChaptersRaw) {
          finalStatus = `I:${missingChaptersRaw}`
        }
        validatedData.push({ name, rollNumber, status: finalStatus, missingChapters: missingChaptersRaw })
      }
    }

    if (validatedData.length === 0) {
      return { success: false, error: 'No valid data found in the uploaded file. Ensure you have Name, Roll Number, and Status (C/I/A) columns.' }
    }

    let messagesQueued = 0

    await prisma.$transaction(async (tx) => {
      const classRecord = await tx.class.findUnique({
        where: { name_schoolId: { name: className, schoolId } }
      })
      
      if (!classRecord) {
        throw new Error(`Class ${className} not found.`)
      }

      const subjectRecord = await tx.subject.upsert({
        where: { name_schoolId: { name: subjectName.trim(), schoolId: schoolId as string } },
        update: {},
        create: { name: subjectName.trim(), schoolId }
      })

      const formattedDate = new Date(checkDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })

      for (const data of validatedData) {
        let student = null
        
        if (data.rollNumber) {
          student = await tx.student.findFirst({
            where: { classId: classRecord.id, rollNumber: data.rollNumber }
          })
        }

        if (!student) {
          student = await tx.student.findFirst({
            where: { classId: classRecord.id, name: data.name }
          })
        }

        if (student && student.fatherPhone && (data.status.startsWith('I') || data.status === 'A' || data.status === 'N')) {
          let studentUrduName = student.urduName;
          if (!studentUrduName) {
             studentUrduName = await translateToUrdu(student.name);
             await tx.student.update({ where: { id: student.id }, data: { urduName: studentUrduName } })
          }
          let subjectUrduName = subjectRecord.urduName;
          if (!subjectUrduName) {
             subjectUrduName = await translateToUrdu(subjectRecord.name);
             await tx.subject.update({ where: { id: subjectRecord.id }, data: { urduName: subjectUrduName } })
          }

          const formattedCheckDate = new Date(checkDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })
          const copyVars = {
            studentName: student.name,
            studentUrduName: studentUrduName,
            className: classRecord.name,
            subjectName,
            subjectUrduName,
            checkDate: formattedCheckDate,
            schoolName: senderName
          }

          let urduMessage = ''
          
          if (data.status === 'C') {
            urduMessage = formatMessageTemplate(messageTemplates.COPY_COMPLETE, copyVars)
          } else if (data.status.startsWith('I')) {
            const missingChapters = data.status.includes(':') 
              ? data.status.split(':')[1]?.trim() 
              : (data.missingChapters || '')
            urduMessage = buildIncompleteMessage({
              template: messageTemplates.COPY_INCOMPLETE,
              ...copyVars,
              missingChapters
            })
          } else if (data.status === 'A') {
            urduMessage = formatMessageTemplate(messageTemplates.COPY_ABSENT, copyVars)
          } else if (data.status === 'N') {
            urduMessage = formatMessageTemplate(messageTemplates.COPY_NOT_BROUGHT, copyVars)
          }

          const footerText = formatMessageTemplate(messageTemplates.MESSAGE_FOOTER, { schoolName: senderName })
          if (footerText && footerText.trim() && !urduMessage.trimEnd().endsWith(footerText.trim())) {
            urduMessage += `\n\n${footerText.trim()}`
          }

          const phoneNumbers = extractPhoneNumbers(student.fatherPhone)
          for (const phone of phoneNumbers) {
            await tx.whatsAppQueue.create({
              data: {
                studentId: student.id,
                phone,
                message: urduMessage,
                status: 'PENDING',
                accountId: accountId
              }
            })
            messagesQueued++
          }
        }

        // Also save to NotebookCheck permanently!
        if (student) {
          const subject = await tx.subject.findUnique({
            where: { name_schoolId: { name: subjectName, schoolId: schoolId as string } }
          })
          
          if (subject) {
            const { startOfDay, endOfDay, targetDate } = normalizeDateRange(checkDate)
            const existingCheck = await tx.notebookCheck.findFirst({
              where: {
                studentId: student.id,
                subjectId: subject.id,
                checkDate: { gte: startOfDay, lte: endOfDay }
              }
            })
            if (existingCheck) {
              await tx.notebookCheck.update({
                where: { id: existingCheck.id },
                data: { status: data.status, checkDate: targetDate }
              })
            } else {
              await tx.notebookCheck.create({
                data: {
                  studentId: student.id,
                  subjectId: subject.id,
                  status: data.status,
                  checkDate: targetDate
                }
              })
            }
          }
        }
      }
    }, {
      maxWait: 10000,
      timeout: 60000 
    })

    revalidatePath('/dashboard/uploads')
    return { success: true, message: `Successfully queued ${messagesQueued} messages for parents regarding copy checking.` }
  } catch (error: any) {
    console.error('Copy Checking Upload Error:', error)
    return { success: false, error: error.message || 'An error occurred during copy checking upload' }
  }
}

export async function getStudentsByClass(classId: string) {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')

  const schoolId = (session.user.role === 'school' ? session.user.id : session.user.schoolId) as string
  if (!schoolId) throw new Error('Unauthorized')

  const classRecord = await prisma.class.findUnique({ where: { id: classId } })
  if (!classRecord || classRecord.schoolId !== schoolId) throw new Error('Class not found')
  if (session.user.role === 'teacher' && !(session.user.classIds || []).includes(classId)) {
    throw new Error('Forbidden')
  }

  await requireSchoolOrTeacherAccess(classRecord.name, classId)

  const students = await prisma.student.findMany({
    where: { classId },
    orderBy: { rollNumber: 'asc' }
  })
  students.sort((a, b) => compareRollNumbers(a.rollNumber, b.rollNumber, a.name, b.name))
  return students
}

export async function getStudentsForCopyCheckAction(
  classId: string,
  subjectName?: string,
  checkDate?: string
) {
  try {
    const session = await auth()
    if (!session?.user) throw new Error('Unauthorized')
    
    const schoolIdCheck = (session?.user?.role === 'school' ? session.user.id : session?.user?.schoolId) as string
    const classRecord = await prisma.class.findUnique({ where: { id: classId } })
    if (!classRecord || (schoolIdCheck && classRecord.schoolId !== schoolIdCheck)) throw new Error('Class not found')

    const authRes = await requireSchoolOrTeacherAccess(classRecord.name, classId, subjectName)
    const schoolId = authRes.schoolId as string as string

    const students = await prisma.student.findMany({
      where: { classId },
      orderBy: { rollNumber: 'asc' }
    })
    students.sort((a, b) => compareRollNumbers(a.rollNumber, b.rollNumber, a.name, b.name))

    if (!subjectName || !checkDate) {
      return {
        success: true,
        students: students.map(s => ({
          id: s.id,
          name: s.name,
          rollNumber: s.rollNumber,
          status: 'C' as const,
          missingChapters: ''
        })),
        hasExistingChecks: false
      }
    }

    const subject = await prisma.subject.findUnique({
      where: { name_schoolId: { name: subjectName, schoolId: schoolId as string } }
    })

    if (!subject) {
      return {
        success: true,
        students: students.map(s => ({
          id: s.id,
          name: s.name,
          rollNumber: s.rollNumber,
          status: 'U' as const,
          missingChapters: ''
        })),
        hasExistingChecks: false
      }
    }

    const { startOfDay, endOfDay } = normalizeDateRange(checkDate)

    const existingChecks = await prisma.notebookCheck.findMany({
      where: {
        studentId: { in: students.map(s => s.id) },
        subjectId: subject.id,
        checkDate: {
          gte: startOfDay,
          lte: endOfDay
        }
      }
    })

    const checkMap = new Map<string, string>()
    for (const c of existingChecks) {
      checkMap.set(c.studentId, c.status)
    }

    const resultStudents = students.map(s => {
      const rawStatus = checkMap.get(s.id)
      let status: 'C' | 'I' | 'A' | 'N' | 'U' = 'U'
      let missingChapters = ''

      if (rawStatus) {
        if (rawStatus.startsWith('I:')) {
          status = 'I'
          missingChapters = rawStatus.substring(2).trim()
        } else if (rawStatus === 'I') {
          status = 'I'
        } else if (rawStatus === 'A') {
          status = 'A'
        } else if (rawStatus === 'N') {
          status = 'N'
        } else if (rawStatus === 'C') {
          status = 'C'
        }
      }

      return {
        id: s.id,
        name: s.name,
        rollNumber: s.rollNumber,
        status,
        missingChapters
      }
    })

    return {
      success: true,
      students: resultStudents,
      hasExistingChecks: existingChecks.length > 0
    }
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to fetch students',
      students: [],
      hasExistingChecks: false
    }
  }
}

export async function saveInteractiveCopyChecksAction(data: {
  classId: string
  subjectName: string
  checkDate: string
  senderMode?: 'personal' | 'school'
  studentChecks: { studentId: string, status: 'C' | 'I' | 'A' | 'N' | string, missingChapters?: string }[]
}) {
  try {
    const session = await auth()
    if (!session?.user) throw new Error('Unauthorized')

    const classRecord = await prisma.class.findUnique({
      where: { id: data.classId }
    })
    if (!classRecord) throw new Error('Class not found')
    const schoolIdFromSession = (session.user.role === 'school' ? session.user.id : session.user.schoolId) as string
    if (classRecord.schoolId !== schoolIdFromSession) throw new Error('Forbidden')

    const authRes = await requireSchoolOrTeacherAccess(classRecord.name, data.classId, data.subjectName)
    const schoolId = authRes.schoolId as string as string
    const accountId = session.user.id
    const senderName = await resolveMessageSenderName({
      schoolId,
      userId: session.user.id,
      role: session.user.role,
      userName: session.user.name,
      senderMode: data.senderMode,
    })
    const messageTemplates = await getSchoolMessageTemplates(schoolId)

    let messagesQueued = 0
    let checksSaved = 0

    await prisma.$transaction(async (tx) => {
      const subject = await tx.subject.upsert({
        where: { name_schoolId: { name: data.subjectName.trim(), schoolId: schoolId as string } },
        update: {},
        create: { name: data.subjectName.trim(), schoolId }
      })

      const { startOfDay, endOfDay, targetDate } = normalizeDateRange(data.checkDate)

      for (const check of data.studentChecks) {
        const student = await tx.student.findUnique({ where: { id: check.studentId }, include: { class: true } })
        if (!student || student.classId !== data.classId || student.class.schoolId !== schoolId) continue

        // If status is 'U' (Unchecked) or empty, remove any existing check for this date and skip alert
        if (!check.status || check.status === 'U') {
          const existingCheck = await tx.notebookCheck.findFirst({
            where: {
              studentId: student.id,
              subjectId: subject.id,
              checkDate: {
                gte: startOfDay,
                lte: endOfDay
              }
            }
          })
          if (existingCheck) {
            await tx.notebookCheck.delete({ where: { id: existingCheck.id } })
          }
          continue
        }

        checksSaved++

        let finalStatus = check.status
        if (check.status === 'I' && check.missingChapters?.trim()) {
          finalStatus = `I:${check.missingChapters.trim()}`
        }

        const existingCheck = await tx.notebookCheck.findFirst({
          where: {
            studentId: student.id,
            subjectId: subject.id,
            checkDate: {
              gte: startOfDay,
              lte: endOfDay
            }
          }
        })

        if (existingCheck) {
          await tx.notebookCheck.update({
            where: { id: existingCheck.id },
            data: { status: finalStatus, checkDate: targetDate }
          })
        } else {
          await tx.notebookCheck.create({
            data: {
              studentId: student.id,
              subjectId: subject.id,
              status: finalStatus,
              checkDate: targetDate
            }
          })
        }

        if (student.fatherPhone && (check.status === 'I' || check.status === 'A' || check.status === 'N')) {
          let studentUrduName = student.urduName;
          if (!studentUrduName) {
             studentUrduName = await translateToUrdu(student.name);
             await tx.student.update({ where: { id: student.id }, data: { urduName: studentUrduName } })
          }
          let subjectUrduName = subject.urduName;
          if (!subjectUrduName) {
             subjectUrduName = await translateToUrdu(subject.name);
             await tx.subject.update({ where: { id: subject.id }, data: { urduName: subjectUrduName } })
          }

          const formattedCheckDate = new Date(data.checkDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })
          const copyVars = {
            studentName: student.name,
            studentUrduName: studentUrduName,
            className: classRecord.name,
            subjectName: data.subjectName,
            subjectUrduName: subjectUrduName,
            checkDate: formattedCheckDate,
            schoolName: senderName
          }

          let urduMessage = ''
          if (check.status === 'I') {
            urduMessage = buildIncompleteMessage({
              template: messageTemplates.COPY_INCOMPLETE,
              ...copyVars,
              missingChapters: check.missingChapters
            })
          } else if (check.status === 'A') {
             urduMessage = formatMessageTemplate(messageTemplates.COPY_ABSENT, copyVars)
          } else if (check.status === 'N') {
             urduMessage = formatMessageTemplate(messageTemplates.COPY_NOT_BROUGHT, copyVars)
          }
          
          const footerText = formatMessageTemplate(messageTemplates.MESSAGE_FOOTER, { schoolName: senderName })
          if (footerText && footerText.trim() && !urduMessage.trimEnd().endsWith(footerText.trim())) {
            urduMessage += `\n\n${footerText.trim()}`
          }

          const phoneNumbers = extractPhoneNumbers(student.fatherPhone)
          for (const phone of phoneNumbers) {
            await tx.whatsAppQueue.create({
              data: {
                studentId: student.id,
                phone,
                message: urduMessage,
                status: 'PENDING',
                accountId: accountId
              }
            })
            messagesQueued++
          }
        }
      }
    }, { maxWait: 10000, timeout: 60000 })

    revalidatePath('/dashboard/uploads')
    return { success: true, message: `Successfully saved copy checks for ${checksSaved} student${checksSaved === 1 ? '' : 's'} (${messagesQueued} alert${messagesQueued === 1 ? '' : 's'} queued).` }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}
export async function deleteNotebookLogsAction(data: { classId: string, subjectId: string, date: string }) {
  try {
    const session = await auth()
    if (!session?.user) throw new Error('Unauthorized')
    const schoolId = (session.user.role === 'school' ? session.user.id : session.user.schoolId) as string
    if (!schoolId) throw new Error('Unauthorized')

    const classRecord = await prisma.class.findUnique({ where: { id: data.classId } })
    if (!classRecord || classRecord.schoolId !== schoolId) throw new Error('Forbidden')
    if (session.user.role === 'teacher' && !(session.user.classIds || []).includes(data.classId)) {
      throw new Error('Forbidden')
    }
    const subject = await prisma.subject.findUnique({ where: { id: data.subjectId } })
    if (!subject || subject.schoolId !== schoolId) throw new Error('Forbidden')

    const startOfDay = new Date(data.date)
    const endOfDay = new Date(data.date)
    endOfDay.setHours(23, 59, 59, 999)

    const result = await prisma.notebookCheck.deleteMany({
      where: {
        student: {
          classId: data.classId,
          class: { schoolId }
        },
        subjectId: data.subjectId,
        checkDate: {
          gte: startOfDay,
          lte: endOfDay
        }
      }
    })

    revalidatePath('/dashboard/uploads')
    return { success: true, message: `Successfully deleted ${result.count} notebook log(s).` }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}
