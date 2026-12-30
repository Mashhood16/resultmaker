'use server'

import * as xlsx from 'xlsx'
import { z } from 'zod'
import prisma from '@/lib/prisma'
import { translateToUrdu } from '@/lib/translate'
import { auth } from '@/auth'
import { logAudit } from '@/lib/audit'
import { revalidatePath, revalidateTag } from 'next/cache'
import { requireSchoolOrTeacherAccess } from './auth-utils'
import { extractPhoneNumbers } from '@/lib/phone-utils'
import { getSchoolMessageTemplates, formatMessageTemplate, resolveMessageSenderName } from '@/lib/message-templates'
import { buildTestRemedialClause, insertRemedialIntoTestMessage, RemedialTaskConfig } from '@/lib/remedial-task'

function findKey(row: Record<string, any>, possibleKeys: string[]) {
  const keys = Object.keys(row)
  return keys.find(k => possibleKeys.some(pk => k.includes(pk)))
}

const rowSchema = z.object({
  Name: z.string().min(1),
  Section: z.string().optional().default(''),
  RollNumber: z.string().optional().default(''),
  Obtained: z.any(),
  Total: z.coerce.number(),
})

export async function uploadMarksAction(formData: FormData) {
  const className = formData.get('className') as string | null
  const subjectName = formData.get('subjectName') as string | null
  
  let schoolId: string
  let accountId: string | null = null
  let senderName = 'School Administration'
  const senderMode = (formData.get('senderMode') as string | null) || 'personal'
  try {
    const authRes = await requireSchoolOrTeacherAccess(className || undefined, undefined, subjectName || undefined)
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

  const file = formData.get('file') as File | null
  const testName = formData.get('testName') as string | null
  const testDate = formData.get('testDate') as string | null
  const defaultTotalMarks = Number(formData.get('totalMarks')) || 100

  if (!file || !className || !subjectName || !testName || !testDate) {
    return { success: false, error: 'Missing required fields including test date' }
  }

  const enableRemedialTask = formData.get('enableRemedialTask') === 'true' || formData.get('enableRemedialTask') === 'on'
  const useGroupTotals = formData.get('useGroupTotals') === 'true' || formData.get('useGroupTotals') === 'on'
  const groupATotalMarks = Number(formData.get('groupATotalMarks')) || 0
  const groupBTotalMarks = Number(formData.get('groupBTotalMarks')) || 0
  const groupCTotalMarks = Number(formData.get('groupCTotalMarks')) || 0
  const remedialThreshold = Number(formData.get('remedialThreshold')) || 0
  const rawGroupAThreshold = formData.get('groupAThreshold') as string | null
  const rawGroupBThreshold = formData.get('groupBThreshold') as string | null
  const rawGroupCThreshold = formData.get('groupCThreshold') as string | null
  const remedialSyllabusScope = (formData.get('remedialSyllabusScope') as 'full' | 'half' | 'custom') || 'full'
  const remedialCustomChapters = (formData.get('remedialCustomChapters') as string) || ''
  const remedialRepetitions = (formData.get('remedialRepetitions') as '1' | '2' | '3' | '4' | '5') || '3'
  const remedialCheckDay = (formData.get('remedialCheckDay') as string) || 'tomorrow'
  const remedialCallParents = formData.get('remedialCallParents') === 'true'

  const remedialConfig: RemedialTaskConfig = {
    enabled: enableRemedialTask,
    thresholdMarks: remedialThreshold,
    groupAThreshold: useGroupTotals && rawGroupAThreshold ? Number(rawGroupAThreshold) : undefined,
    groupBThreshold: useGroupTotals && rawGroupBThreshold ? Number(rawGroupBThreshold) : undefined,
    groupCThreshold: useGroupTotals && rawGroupCThreshold ? Number(rawGroupCThreshold) : undefined,
    syllabusScope: remedialSyllabusScope,
    customChapters: remedialCustomChapters,
    repetitions: remedialRepetitions,
    checkDay: remedialCheckDay,
    callParents: remedialCallParents
  }

  if (file.size > 10 * 1024 * 1024) {
    return { success: false, error: 'File size exceeds maximum allowable limit (10MB)' }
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

      const nameKey = findKey(row, ['name of student', 'student name', 'name', 'student'])
      const sectionKey = findKey(row, ['section', 'sec', 'class section'])
      const rollNoKey = findKey(row, ['roll no.', 'roll no', 'r.no', 's.no', 'roll number'])
      const totalKey = findKey(row, ['total marks', 'total', 'out of'])
      
      // Exclude totalKey from the row before searching for obtained marks to prevent 'total marks' matching 'marks'
      const rowWithoutTotal = { ...row }
      if (totalKey) delete rowWithoutTotal[totalKey]
      const obtainedKey = findKey(rowWithoutTotal, ['obtained marks', 'marks obtained', 'obtained', 'score', 'marks', 'obt'])

      const parsedRow = rowSchema.safeParse({
        Name: nameKey ? String(row[nameKey]) : undefined,
        Section: sectionKey ? String(row[sectionKey]) : '',
        RollNumber: rollNoKey ? String(row[rollNoKey]) : '',
        Obtained: obtainedKey ? row[obtainedKey] : undefined,
        Total: totalKey && row[totalKey] ? row[totalKey] : defaultTotalMarks,
      })

      if (parsedRow.success) {
        let obtained = parsedRow.data.Obtained
        let isAbsent = false

        if (typeof obtained === 'string') {
          const lower = obtained.toLowerCase().trim()
          if (lower === 'a' || lower === 'absent') {
            isAbsent = true
            obtained = 0
          } else if (lower === 'zero' || lower === '00') {
            obtained = 0
          } else {
            obtained = parseFloat(obtained)
          }
        } else if (typeof obtained === 'number') {
          // Keep as is
        } else {
          continue 
        }

        if (isNaN(obtained)) continue

        const total = parsedRow.data.Total
        if (total <= 0) continue

        const percentage = (obtained / total) * 100

        validatedData.push({
          name: parsedRow.data.Name.trim(),
          section: parsedRow.data.Section.trim(),
          rollNumber: parsedRow.data.RollNumber ? parsedRow.data.RollNumber.trim() : null,
          marksObtained: obtained,
          totalMarks: total,
          percentage: Number(percentage.toFixed(2)),
          isAbsent
        })
      }
    }

    if (validatedData.length === 0) {
      return { success: false, error: 'No valid data found in the uploaded file' }
    }

    const { absentCount, classRecordId, classRecordName, subjectRecordName } = await prisma.$transaction(async (tx) => {
      const classRecord = await tx.class.upsert({
        where: { name_schoolId: { name: className, schoolId } },
        update: {},
        create: { name: className, schoolId }
      })

      const subjectRecord = await tx.subject.upsert({
        where: { name_schoolId: { name: subjectName.trim(), schoolId } },
        update: {},
        create: { name: subjectName.trim(), schoolId }
      })

      const processedStudentIds = new Set<string>()

      for (const data of validatedData) {
        // Attempt to intelligently map to an existing student from the master roster
        let student = null;
        
        if (data.rollNumber) {
          student = await tx.student.findFirst({
            where: { classId: classRecord.id, rollNumber: data.rollNumber }
          })
        }

        if (!student) {
          const studentsWithName = await tx.student.findMany({
            where: { classId: classRecord.id, name: data.name }
          })
          
          if (data.rollNumber) {
            student = studentsWithName.find(s => s.rollNumber === null) || null
          } else {
            student = studentsWithName[0] || null
          }
        }

        // If still not found, create a placeholder student to not block the upload
        if (!student) {
          student = await tx.student.create({
            data: {
              name: data.name,
              classId: classRecord.id,
              section: data.section,
              rollNumber: data.rollNumber,
              showInLeaderboard: true
            }
          })
        }

        processedStudentIds.add(student.id)

        const effectiveTotalMarks =
          useGroupTotals && student.studyGroup === 'A' && groupATotalMarks > 0
            ? groupATotalMarks
            : useGroupTotals && student.studyGroup === 'B' && groupBTotalMarks > 0
            ? groupBTotalMarks
            : useGroupTotals && student.studyGroup === 'C' && groupCTotalMarks > 0
            ? groupCTotalMarks
            : data.totalMarks

        const effectivePercentage = data.isAbsent
          ? 0
          : Number(((data.marksObtained / effectiveTotalMarks) * 100).toFixed(2))

        await tx.score.upsert({
          where: {
            studentId_subjectId_testName: {
              studentId: student.id,
              subjectId: subjectRecord.id,
              testName: testName
            }
          },
          update: {
            marksObtained: data.marksObtained,
            totalMarks: effectiveTotalMarks,
            percentage: effectivePercentage,
            isAbsent: data.isAbsent,
            testDate: new Date(testDate)
          },
          create: {
            studentId: student.id,
            subjectId: subjectRecord.id,
            testName: testName,
            testDate: new Date(testDate),
            marksObtained: data.marksObtained,
            totalMarks: effectiveTotalMarks,
            percentage: effectivePercentage,
            isAbsent: data.isAbsent
          }
        })

        if (student.fatherPhone) {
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
          const d = new Date(testDate);
          const urduDate = `${d.getDate()}-${d.getMonth()+1}-${d.getFullYear()}`;
          const formattedDate = new Date(testDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' });
          
          const templateVars = {
            studentName: student.name,
            studentUrduName: studentUrduName,
            className: classRecord.name,
            subjectName: subjectRecord.name,
            subjectUrduName: subjectUrduName,
            testDate: formattedDate,
            urduDate: urduDate,
            marksObtained: data.marksObtained,
            totalMarks: effectiveTotalMarks,
            percentage: Math.round(effectivePercentage),
            schoolName: senderName
          };

          let urduMessage = '';
          if (data.isAbsent) {
            urduMessage = formatMessageTemplate(messageTemplates.TEST_ABSENT, templateVars);
          } else if (effectivePercentage >= 70) {
            urduMessage = formatMessageTemplate(messageTemplates.TEST_HIGH, templateVars);
          } else if (effectivePercentage >= 40) {
            urduMessage = formatMessageTemplate(messageTemplates.TEST_AVERAGE, templateVars);
          } else {
            urduMessage = formatMessageTemplate(messageTemplates.TEST_LOW, templateVars);
          }
          
          const effectiveMarks = data.isAbsent ? 0 : data.marksObtained;
          if (remedialConfig.enabled) {
            const remedialClause = buildTestRemedialClause(
              remedialConfig,
              effectiveMarks,
              data.isAbsent,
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
            await tx.whatsAppQueue.create({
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

      // Automatically mark students not in excel sheet but in the student roster for this class as absent
      const rosterStudents = await tx.student.findMany({
        where: { classId: classRecord.id }
      })

      const testTotalMarks = validatedData[0]?.totalMarks || defaultTotalMarks || 100

      let absentCount = 0
      for (const rosterStudent of rosterStudents) {
        if (!processedStudentIds.has(rosterStudent.id)) {
          const rosterTotalMarks =
            useGroupTotals && rosterStudent.studyGroup === 'A' && groupATotalMarks > 0
              ? groupATotalMarks
              : useGroupTotals && rosterStudent.studyGroup === 'B' && groupBTotalMarks > 0
              ? groupBTotalMarks
              : useGroupTotals && rosterStudent.studyGroup === 'C' && groupCTotalMarks > 0
              ? groupCTotalMarks
              : testTotalMarks

          await tx.score.upsert({
            where: {
              studentId_subjectId_testName: {
                studentId: rosterStudent.id,
                subjectId: subjectRecord.id,
                testName: testName
              }
            },
            update: {
              marksObtained: 0,
              totalMarks: rosterTotalMarks,
              percentage: 0,
              isAbsent: true
            },
            create: {
              studentId: rosterStudent.id,
              subjectId: subjectRecord.id,
              testName: testName,
              marksObtained: 0,
              totalMarks: rosterTotalMarks,
              percentage: 0,
              isAbsent: true
            }
          })
          
          if (rosterStudent.fatherPhone) {
            let subjectUrduName = subjectRecord.urduName;
            if (!subjectUrduName) {
              subjectUrduName = await translateToUrdu(subjectRecord.name);
              await tx.subject.update({ where: { id: subjectRecord.id }, data: { urduName: subjectUrduName } });
            }
            const d = new Date(testDate);
            const urduDate = `${d.getDate()}-${d.getMonth() + 1}-${d.getFullYear()}`;
            const formattedDate = new Date(testDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' });
            const absentVars = {
              studentName: rosterStudent.name,
              studentUrduName: rosterStudent.urduName || rosterStudent.name,
              className: classRecord.name,
              subjectName: subjectRecord.name,
              subjectUrduName: subjectUrduName,
              testDate: formattedDate,
              urduDate: urduDate,
              marksObtained: 0,
              totalMarks: rosterTotalMarks,
              percentage: 0,
              schoolName: senderName
            };
            let urduMessage = formatMessageTemplate(messageTemplates.TEST_ABSENT, absentVars);
            if (remedialConfig.enabled) {
              const absentClause = buildTestRemedialClause(remedialConfig, 0, true, rosterStudent.studyGroup);
              if (absentClause) {
                urduMessage = insertRemedialIntoTestMessage(urduMessage, absentClause);
              }
            }
            const footerText = formatMessageTemplate(messageTemplates.MESSAGE_FOOTER, { schoolName: senderName });
            if (footerText && footerText.trim()) {
              urduMessage += `\n\n${footerText.trim()}`;
            }
            
            const phoneNumbers = extractPhoneNumbers(rosterStudent.fatherPhone);
            for (const phone of phoneNumbers) {
              await tx.whatsAppQueue.create({
                data: {
                  studentId: rosterStudent.id,
                  phone,
                  message: urduMessage,
                  status: 'PENDING',
                  accountId: accountId
                }
              });
            }
          }
          
          absentCount++
        }
      }

      return {
        absentCount,
        classRecordId: classRecord.id,
        classRecordName: classRecord.name,
        subjectRecordName: subjectRecord.name
      }
    }, {
      maxWait: 10000,
      timeout: 60000 // 60 seconds
    })

    {
      const session = await auth()
      await logAudit({
        schoolId,
        actorId: session?.user?.id,
        actorName: session?.user?.name || session?.user?.username || 'Staff',
        actorRole: session?.user?.role || 'staff',
        action: 'WHATSAPP_QUEUE',
        entityType: 'WhatsAppQueue',
        entityId: `${classRecordId}:${testName}`,
        summary: `Queued WhatsApp test results for ${classRecordName} / ${subjectRecordName} (${testName}) — ${validatedData.length} uploaded, ${absentCount} absent`,
        metadata: { className: classRecordName, subjectName: subjectRecordName, testName, uploadedCount: validatedData.length, absentCount }
      })
    }

    revalidatePath('/')
    revalidatePath('/dashboard')
    revalidatePath(`/${classRecordId}`)
    revalidatePath(`/leaderboard/${encodeURIComponent(classRecordName)}`, 'layout')
    revalidatePath(`/public/leaderboard/${classRecordId}`, 'layout')
    revalidateTag('leaderboard')
    return { success: true, message: `Successfully processed ${validatedData.length} records${absentCount > 0 ? ` (${absentCount} roster students marked absent)` : ''}.` }
  } catch (error: any) {
    console.error('Upload Error:', error)
    const isPrisma = error?.name?.includes('Prisma') || error?.code?.startsWith('P')
    const safeError = isPrisma ? 'Database error occurred while processing marks.' : (error.message || 'An error occurred during upload')
    return { success: false, error: safeError }
  }
}

export async function deleteUploadedMarksAction(className: string, subjectName: string, testName: string) {
  let schoolId: string
  try {
    const authRes = await requireSchoolOrTeacherAccess(className, undefined, subjectName)
    schoolId = authRes.schoolId as string
  } catch (e: any) {
    return { success: false, error: e.message }
  }

  try {
    // Find the class and subject to get their IDs
    const classRecord = await prisma.class.findUnique({
      where: { name_schoolId: { name: className, schoolId } }
    });
    const subjectRecord = await prisma.subject.findUnique({
      where: { name_schoolId: { name: subjectName, schoolId } }
    });

    if (!classRecord || !subjectRecord) {
      return { success: true } // Already doesn't exist
    }

    // Delete all scores for this subject and test in this class
    const deleted = await prisma.score.deleteMany({
      where: {
        subjectId: subjectRecord.id,
        testName: testName,
        student: {
          classId: classRecord.id
        }
      }
    })

    const session = await auth()
    await logAudit({
      schoolId,
      actorId: session?.user?.id,
      actorName: session?.user?.name || session?.user?.username || 'Staff',
      actorRole: session?.user?.role || 'staff',
      action: 'SCORE_DELETE',
      entityType: 'Score',
      entityId: `${classRecord.id}:${subjectRecord.id}:${testName}`,
      summary: `Deleted ${deleted.count} scores for ${className} / ${subjectName} (${testName})`,
      metadata: { className, subjectName, testName, deletedCount: deleted.count }
    })

    revalidatePath('/dashboard')
    revalidatePath(`/leaderboard/${encodeURIComponent(classRecord.name)}`, 'layout')
    revalidatePath(`/public/leaderboard/${classRecord.id}`, 'layout')
    revalidateTag('leaderboard')
    return { success: true, message: `Deleted all scores for ${subjectName}.` }
  } catch (error: any) {
    console.error('Delete Error:', error)
    return { success: false, error: 'An error occurred while deleting' }
  }
}

export async function uploadMasterMarksAction(formData: FormData) {
  const className = formData.get('className') as string | null

  let schoolId: string
  try {
    const authRes = await requireSchoolOrTeacherAccess(className || undefined)
    schoolId = authRes.schoolId as string
  } catch (e: any) {
    return { success: false, error: e.message }
  }

  const file = formData.get('file') as File | null
  const testName = formData.get('testName') as string | null
  const subjectTotalMarksStr = formData.get('subjectTotalMarks') as string | null
  const subjectsStr = formData.get('subjects') as string | null

  if (!file || !className || !testName || !subjectsStr || !subjectTotalMarksStr) {
    return { success: false, error: 'Missing required fields' }
  }

  const expectedSubjects = JSON.parse(subjectsStr) as string[]
  
  // Teachers must have access to all uploaded subjects in this class
  try {
    const authRes = await requireSchoolOrTeacherAccess(className || undefined)
    if (authRes.session.user.role === 'teacher') {
      for (const sub of expectedSubjects) {
        await requireSchoolOrTeacherAccess(className || undefined, undefined, sub)
      }
    }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
  const subjectTotalMarks = JSON.parse(subjectTotalMarksStr) as Record<string, string>
  const lowerExpectedSubjects = expectedSubjects.map(s => s.toLowerCase().trim())

  if (file.size > 10 * 1024 * 1024) {
    return { success: false, error: 'File size exceeds maximum allowable limit (10MB)' }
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

      const nameKey = findKey(row, ['name of student', 'student name', 'name', 'student'])
      const sectionKey = findKey(row, ['section', 'sec', 'class section'])
      const rollNoKey = findKey(row, ['roll no.', 'roll no', 'r.no', 's.no', 'roll number'])

      const name = nameKey ? String(row[nameKey]).trim() : undefined
      const section = sectionKey ? String(row[sectionKey]).trim() : ''
      const rollNumber = rollNoKey ? String(row[rollNoKey]).trim() : ''

      if (!name) continue // Must have a name

      const studentSubjects: any[] = []

      for (let i = 0; i < expectedSubjects.length; i++) {
        const expected = expectedSubjects[i]
        const lowerExpected = lowerExpectedSubjects[i]
        
        // Find if this subject exists as a column in the row
        const subjectKey = Object.keys(row).find(k => k === lowerExpected || k.includes(lowerExpected))
        
        if (subjectKey !== undefined) {
          let obtained = row[subjectKey]
          let isAbsent = false

          if (typeof obtained === 'string') {
            const lower = obtained.toLowerCase().trim()
            if (lower === 'a' || lower === 'absent') {
              isAbsent = true
              obtained = 0
            } else if (lower === 'zero' || lower === '00') {
              obtained = 0
            } else {
              obtained = parseFloat(obtained)
            }
          }

          if (isNaN(obtained)) continue
          
          const totalMks = Number(subjectTotalMarks[expected]) || 100
          const percentage = (obtained / totalMks) * 100

          studentSubjects.push({
            subjectName: expected,
            marksObtained: obtained,
            totalMarks: totalMks,
            percentage: Number(percentage.toFixed(2)),
            isAbsent
          })
        }
      }

      if (studentSubjects.length > 0) {
        validatedData.push({
          name,
          section,
          rollNumber,
          subjects: studentSubjects
        })
      }
    }

    if (validatedData.length === 0) {
      return { success: false, error: 'No valid data found in the uploaded file' }
    }

    const { absentStudentsCount, classRecordId, classRecordName } = await prisma.$transaction(async (tx) => {
      const classRecord = await tx.class.upsert({
        where: { name_schoolId: { name: className, schoolId } },
        update: {},
        create: { name: className, schoolId }
      })

      // Ensure all subjects exist
      const subjectRecords: Record<string, string> = {}
      for (const sub of expectedSubjects) {
        const rec = await tx.subject.upsert({
          where: { name_schoolId: { name: sub, schoolId } },
          update: {},
          create: { name: sub, schoolId }
        })
        subjectRecords[sub] = rec.id
      }

      const processedStudentIds = new Set<string>()

      for (const data of validatedData) {
        let student = null;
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
        if (!student) {
          student = await tx.student.create({
            data: {
              name: data.name,
              classId: classRecord.id,
              section: data.section,
              rollNumber: data.rollNumber,
              showInLeaderboard: true
            }
          })
        }

        processedStudentIds.add(student.id)

        for (const sub of data.subjects) {
          const subjectId = subjectRecords[sub.subjectName]
          if (!subjectId) continue

          await tx.score.upsert({
            where: {
              studentId_subjectId_testName: {
                studentId: student.id,
                subjectId: subjectId,
                testName: testName
              }
            },
            update: {
              marksObtained: sub.marksObtained,
              totalMarks: sub.totalMarks,
              percentage: sub.percentage,
              isAbsent: sub.isAbsent
            },
            create: {
              studentId: student.id,
              subjectId: subjectId,
              testName: testName,
              marksObtained: sub.marksObtained,
              totalMarks: sub.totalMarks,
              percentage: sub.percentage,
              isAbsent: sub.isAbsent
            }
          })
        }
      }

      // Automatically mark students not in excel sheet but in the student roster for this class as absent
      const rosterStudents = await tx.student.findMany({
        where: { classId: classRecord.id }
      })

      let absentStudentsCount = 0
      for (const rosterStudent of rosterStudents) {
        if (!processedStudentIds.has(rosterStudent.id)) {
          absentStudentsCount++
          for (const sub of expectedSubjects) {
            const subjectId = subjectRecords[sub]
            if (!subjectId) continue
            const totalMks = Number(subjectTotalMarks[sub]) || 100

            await tx.score.upsert({
              where: {
                studentId_subjectId_testName: {
                  studentId: rosterStudent.id,
                  subjectId: subjectId,
                  testName: testName
                }
              },
              update: {
                marksObtained: 0,
                totalMarks: totalMks,
                percentage: 0,
                isAbsent: true
              },
              create: {
                studentId: rosterStudent.id,
                subjectId: subjectId,
                testName: testName,
                marksObtained: 0,
                totalMarks: totalMks,
                percentage: 0,
                isAbsent: true
              }
            })
          }
        }
      }

      return { absentStudentsCount, classRecordId: classRecord.id, classRecordName: classRecord.name }
    }, {
      maxWait: 10000,
      timeout: 60000 // 60 seconds
    })

    {
      const session = await auth()
      await logAudit({
        schoolId,
        actorId: session?.user?.id,
        actorName: session?.user?.name || session?.user?.username || 'Staff',
        actorRole: session?.user?.role || 'staff',
        action: 'WHATSAPP_QUEUE',
        entityType: 'WhatsAppQueue',
        entityId: `${classRecordId}:${testName}`,
        summary: `Queued WhatsApp test results for ${classRecordName} (${testName}) — ${validatedData.length} uploaded, ${absentStudentsCount} absent`,
        metadata: { className: classRecordName, subjectName: expectedSubjects.join(', '), testName, uploadedCount: validatedData.length, absentCount: absentStudentsCount }
      })
    }

    revalidatePath('/')
    revalidatePath('/dashboard')
    revalidatePath(`/${classRecordId}`)
    revalidatePath(`/leaderboard/${encodeURIComponent(classRecordName)}`, 'layout')
    revalidatePath(`/public/leaderboard/${classRecordId}`, 'layout')
    revalidateTag('leaderboard')
    return { success: true, message: `Successfully processed ${validatedData.length} students across all subjects${absentStudentsCount > 0 ? ` (${absentStudentsCount} roster students marked absent)` : ''}.` }
  } catch (error: any) {
    console.error('Master Upload Error:', error)
    const isPrisma = error?.name?.includes('Prisma') || error?.code?.startsWith('P')
    const safeError = isPrisma ? 'Database error occurred while processing master marks.' : (error.message || 'An error occurred during master upload')
    return { success: false, error: safeError }
  }
}

export async function getTestNamesForClassAction(className: string) {
  let schoolId: string
  try {
    const authRes = await requireSchoolOrTeacherAccess(className)
    schoolId = authRes.schoolId as string
  } catch (e: any) {
    return { success: false, error: e.message }
  }

  try {
    const scores = await prisma.score.findMany({
      where: {
        student: {
          class: {
            name: className,
            schoolId: schoolId
          }
        }
      },
      select: {
        testName: true
      },
      distinct: ['testName']
    })

    const testNames = scores.map(s => s.testName).sort()
    return { success: true, testNames }
  } catch (error) {
    console.error(error)
    return { success: false, error: 'Failed to fetch test names' }
  }
}
