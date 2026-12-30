'use server'

import prisma from '@/lib/prisma'
import { translateToUrdu } from '@/lib/translate'
import { auth } from '@/auth'
import { revalidatePath, revalidateTag } from 'next/cache'
import { extractPhoneNumbers } from '@/lib/phone-utils'
import { compareRollNumbers } from '@/lib/sort-utils'
import { getSchoolMessageTemplates, formatMessageTemplate, resolveMessageSenderName } from '@/lib/message-templates'
import { buildTestRemedialClause, insertRemedialIntoTestMessage, RemedialTaskConfig } from '@/lib/remedial-task'

export async function getStudentsByClassId(classId: string) {
  const session = await auth()
  if (!session?.user) return { success: false, error: 'Unauthorized' }

  const schoolId = (session.user.role === 'school' ? session.user.id : session.user.schoolId) as string
  if (!schoolId) return { success: false, error: 'Unauthorized' }

  // Verify the class belongs to this school and (for teachers) is assigned.
  const cls = await prisma.class.findUnique({ where: { id: classId }, select: { schoolId: true } })
  if (!cls || cls.schoolId !== schoolId) return { success: false, error: 'Forbidden' }
  if (session.user.role === 'teacher' && !(session.user.classIds || []).includes(classId)) {
    return { success: false, error: 'Forbidden' }
  }

  try {
    const students = await prisma.student.findMany({
      where: { classId },
      orderBy: { rollNumber: 'asc' }
    })
    students.sort((a, b) => compareRollNumbers(a.rollNumber, b.rollNumber, a.name, b.name))
    return { success: true, students }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function uploadManualMarksAction(data: {
  classId: string
  subjectName: string
  testName: string
  testDate: string
  totalMarks: number
  useGroupTotals?: boolean
  groupATotalMarks?: number
  groupBTotalMarks?: number
  groupCTotalMarks?: number
  senderMode?: 'personal' | 'school'
  students: { id: string, marksObtained: number, isAbsent: boolean }[]
  remedialConfig?: RemedialTaskConfig
}) {
  const session = await auth()
  if (!session?.user) return { success: false, error: 'Unauthorized' }

  try {
    const schoolId = (session.user.role === 'school' ? session.user.id : session.user.schoolId) as string
    const accountId = session.user.id
    const senderName = await resolveMessageSenderName({
      schoolId,
      userId: session.user.id,
      role: session.user.role,
      userName: session.user.name,
      senderMode: data.senderMode,
    })
    const messageTemplates = await getSchoolMessageTemplates(schoolId)

    // Upsert Subject
    const subjectRecord = await prisma.subject.upsert({
      where: { name_schoolId: { name: data.subjectName.trim(), schoolId } },
      update: {},
      create: { name: data.subjectName.trim(), schoolId }
    })

    const classRecord = await prisma.class.findUnique({ where: { id: data.classId } })
    if (!classRecord || classRecord.schoolId !== schoolId) throw new Error('Class not found')
    if (session.user.role === 'teacher' && !(session.user.classIds || []).includes(data.classId)) {
      throw new Error('Forbidden: You are not assigned to this class')
    }

    for (const studentData of data.students) {
      const student = await prisma.student.findUnique({ where: { id: studentData.id }, include: { class: true } })
      if (!student || student.classId !== data.classId || student.class.schoolId !== schoolId) {
        throw new Error('Student does not belong to this class')
      }
      const studentTotalMarks =
        data.useGroupTotals && student?.studyGroup === 'A' && data.groupATotalMarks && data.groupATotalMarks > 0
          ? data.groupATotalMarks
          : data.useGroupTotals && student?.studyGroup === 'B' && data.groupBTotalMarks && data.groupBTotalMarks > 0
          ? data.groupBTotalMarks
          : data.useGroupTotals && student?.studyGroup === 'C' && data.groupCTotalMarks && data.groupCTotalMarks > 0
          ? data.groupCTotalMarks
          : data.totalMarks

      const percentage = studentData.isAbsent ? 0 : (studentData.marksObtained / studentTotalMarks) * 100
      
      await prisma.score.upsert({
        where: {
          studentId_subjectId_testName: {
            studentId: studentData.id,
            subjectId: subjectRecord.id,
            testName: data.testName
          }
        },
        update: {
          marksObtained: studentData.isAbsent ? 0 : studentData.marksObtained,
          totalMarks: studentTotalMarks,
          percentage: Number(percentage.toFixed(2)),
          isAbsent: studentData.isAbsent,
          testDate: new Date(data.testDate)
        },
        create: {
          studentId: studentData.id,
          subjectId: subjectRecord.id,
          testName: data.testName,
          testDate: new Date(data.testDate),
          marksObtained: studentData.isAbsent ? 0 : studentData.marksObtained,
          totalMarks: studentTotalMarks,
          percentage: Number(percentage.toFixed(2)),
          isAbsent: studentData.isAbsent
        }
      })

      // Generate WhatsApp messages
      if (student && student.fatherPhone) {
        let studentUrduName = student.urduName;
        if (!studentUrduName) {
           studentUrduName = await translateToUrdu(student.name);
           await prisma.student.update({ where: { id: student.id }, data: { urduName: studentUrduName } })
        }
        let subjectUrduName = subjectRecord.urduName;
        if (!subjectUrduName) {
           subjectUrduName = await translateToUrdu(subjectRecord.name);
           await prisma.subject.update({ where: { id: subjectRecord.id }, data: { urduName: subjectUrduName } })
        }

        const formattedDate = new Date(data.testDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })
        const d = new Date(data.testDate);
        const urduDate = `${d.getDate()}-${d.getMonth()+1}-${d.getFullYear()}`;
        
        const templateVars = {
          studentName: student.name,
          studentUrduName: studentUrduName,
          className: classRecord.name,
          subjectName: subjectRecord.name,
          subjectUrduName: subjectUrduName,
          testDate: formattedDate,
          urduDate: urduDate,
          marksObtained: studentData.marksObtained,
          totalMarks: studentTotalMarks,
          percentage: Math.round(percentage),
          schoolName: senderName
        };

        let urduMessage = '';
        if (studentData.isAbsent) {
          urduMessage = formatMessageTemplate(messageTemplates.TEST_ABSENT, templateVars);
        } else if (percentage >= 70) {
          urduMessage = formatMessageTemplate(messageTemplates.TEST_HIGH, templateVars);
        } else if (percentage >= 40) {
          urduMessage = formatMessageTemplate(messageTemplates.TEST_AVERAGE, templateVars);
        } else {
          urduMessage = formatMessageTemplate(messageTemplates.TEST_LOW, templateVars);
        }
        
        const effectiveMarks = studentData.isAbsent ? 0 : studentData.marksObtained;
        if (data.remedialConfig?.enabled) {
          const remedialClause = buildTestRemedialClause(
            data.remedialConfig,
            effectiveMarks,
            studentData.isAbsent,
            student.studyGroup
          );
          if (remedialClause) {
            urduMessage = insertRemedialIntoTestMessage(urduMessage, remedialClause);
          }
        }
        
        const footerText = formatMessageTemplate(messageTemplates.MESSAGE_FOOTER, { schoolName: senderName });
        if (footerText && footerText.trim() && !urduMessage.trimEnd().endsWith(footerText.trim())) {
          urduMessage += `\n\n${footerText.trim()}`;
        }
        
        const phoneNumbers = extractPhoneNumbers(student.fatherPhone);
        for (const phone of phoneNumbers) {
          await prisma.whatsAppQueue.create({
            data: {
              studentId: student.id,
              phone,
              message: urduMessage,
              status: 'PENDING',
              accountId: accountId
            }
          });
        }
      }
    }

    revalidatePath('/dashboard/uploads')
    revalidatePath('/dashboard')
    revalidatePath(`/leaderboard/${encodeURIComponent(classRecord.name)}`, 'layout')
    revalidatePath(`/public/leaderboard/${classRecord.id}`, 'layout')
    revalidateTag('leaderboard')
    return { success: true, message: `Successfully uploaded manual results for ${data.students.length} students.` }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}
