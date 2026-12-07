'use server'

import * as xlsx from 'xlsx'
import { z } from 'zod'
import prisma from '@/lib/prisma'
import { auth } from '@/auth'
import { revalidatePath } from 'next/cache'
import { requireSchoolOrTeacherAccess } from './auth-utils'
import { extractPhoneNumbers, formatPhoneList, mergePhoneInputs } from '@/lib/phone-utils'
import { compareRollNumbers } from '@/lib/sort-utils'

function findKey(row: Record<string, any>, possibleKeys: string[]) {
  const keys = Object.keys(row)
  return keys.find(k => possibleKeys.some(pk => k.includes(pk)))
}

function findAllMatchingValues(row: Record<string, any>, possibleKeySubstrings: string[]): string[] {
  const keys = Object.keys(row)
  const values: string[] = []
  for (const k of keys) {
    if (possibleKeySubstrings.some(pk => k.includes(pk))) {
      const val = row[k]
      if (val !== undefined && val !== null && String(val).trim()) {
        values.push(String(val).trim())
      }
    }
  }
  return values
}

const rosterRowSchema = z.object({
  Name: z.string().min(1),
  ClassName: z.string().optional().default(''),
  RegistrationNumber: z.string().optional().default(''),
  RollNumber: z.string().optional().default(''),
  Section: z.string().optional().default(''),
  FatherName: z.string().optional().default(''),
  FatherPhone: z.string().optional().default(''),
  FatherCnic: z.string().optional().default(''),
})

export async function uploadStudentRosterAction(formData: FormData) {
  const defaultClassName = formData.get('className') as string | null

  let schoolId: string
  let authRes: any
  try {
    authRes = await requireSchoolOrTeacherAccess(defaultClassName || undefined)
    schoolId = authRes.schoolId
  } catch (e: any) {
    return { success: false, error: e.message }
  }

  const file = formData.get('file') as File | null

  if (!file) {
    return { success: false, error: 'Missing required fields' }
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

      // Flexible column mapping
      const nameKey = findKey(row, ['name', 'student', 'student name'])
      const classKey = findKey(row, ['class', 'grade'])
      const regNoKey = findKey(row, ['reg no', 'registration', 'reg. no', 'reg number'])
      const rollNoKey = findKey(row, ['roll no', 'roll number', 'r.no', 'class roll'])
      const sectionKey = findKey(row, ['section', 'sec'])
      const fatherNameKey = findKey(row, ['father name', "father's name", 'parent name'])
      const phoneValues = findAllMatchingValues(row, ['phone', 'contact', 'mobile', 'whatsapp', 'cell'])
      const mergedPhone = mergePhoneInputs(...phoneValues)
      const fatherCnicKey = findKey(row, ['cnic', 'id card', 'father cnic', 'parent cnic'])

      const parsedRow = rosterRowSchema.safeParse({
        Name: nameKey ? String(row[nameKey]) : undefined,
        ClassName: classKey ? String(row[classKey]) : (defaultClassName || ''),
        RegistrationNumber: regNoKey ? String(row[regNoKey]) : '',
        RollNumber: rollNoKey ? String(row[rollNoKey]) : '',
        Section: sectionKey ? String(row[sectionKey]) : '',
        FatherName: fatherNameKey ? String(row[fatherNameKey]) : '',
        FatherPhone: mergedPhone || '',
        FatherCnic: fatherCnicKey ? String(row[fatherCnicKey]) : '',
      })

      if (parsedRow.success && parsedRow.data.ClassName.trim()) {
        validatedData.push({
          name: parsedRow.data.Name.trim(),
          className: parsedRow.data.ClassName.trim(),
          registrationNumber: parsedRow.data.RegistrationNumber.trim() || null,
          rollNumber: parsedRow.data.RollNumber.trim() || null,
          section: parsedRow.data.Section.trim() || null,
          fatherName: parsedRow.data.FatherName.trim() || null,
          fatherPhone: parsedRow.data.FatherPhone.trim() || null,
          fatherCnic: parsedRow.data.FatherCnic.trim() || null,
        })
      }
    }

    if (validatedData.length === 0) {
      return { success: false, error: 'No valid data found in the uploaded file. Make sure every row has a Name and Class (or you provided a default Class).' }
    }

    if (authRes.isTeacher) {
      const assignedClasses = await prisma.class.findMany({
        where: { id: { in: authRes.classIds }, schoolId },
        select: { name: true }
      })
      const allowedNames = new Set(assignedClasses.map(c => c.name.toLowerCase().trim()))
      for (const item of validatedData) {
        if (!allowedNames.has(item.className.toLowerCase().trim())) {
          return {
            success: false,
            error: `Unauthorized: You are not assigned to class "${item.className}" in the uploaded roster.`
          }
        }
      }
    }

    await prisma.$transaction(async (tx) => {
      // cache classes
      const classCache = new Map<string, any>()

      for (const data of validatedData) {
        let classRecord = classCache.get(data.className)
        if (!classRecord) {
          classRecord = await tx.class.upsert({
            where: { name_schoolId: { name: data.className, schoolId } },
            update: {},
            create: { name: data.className, schoolId }
          })
          classCache.set(data.className, classRecord)
        }

        let existingStudent = null
        if (data.registrationNumber) {
          existingStudent = await tx.student.findFirst({
            where: { classId: classRecord.id, registrationNumber: data.registrationNumber }
          })
        }

        if (!existingStudent) {
          existingStudent = await tx.student.findFirst({
            where: {
              classId: classRecord.id,
              name: { equals: data.name, mode: 'insensitive' },
              ...(data.section ? { section: data.section } : {})
            }
          })
        }

        if (!existingStudent && data.rollNumber) {
          existingStudent = await tx.student.findFirst({
            where: { classId: classRecord.id, rollNumber: data.rollNumber }
          })
        }

        // Before updating or creating, check if data.rollNumber conflicts with ANOTHER student in this class
        if (data.rollNumber) {
          const conflictStudent = await tx.student.findFirst({
            where: {
              classId: classRecord.id,
              rollNumber: data.rollNumber,
              ...(existingStudent ? { id: { not: existingStudent.id } } : {})
            }
          })
          if (conflictStudent) {
            // Temporarily displace conflict's roll number so uniqueness check doesn't crash
            await tx.student.update({
              where: { id: conflictStudent.id },
              data: { rollNumber: `__TMP_UPLOAD_${Date.now()}_${conflictStudent.id}` }
            })
          }
        }

        if (existingStudent) {
          await tx.student.update({
            where: { id: existingStudent.id },
            data: {
              name: data.name.length > existingStudent.name.length ? data.name : existingStudent.name,
              registrationNumber: data.registrationNumber || existingStudent.registrationNumber,
              rollNumber: data.rollNumber || existingStudent.rollNumber,
              fatherName: data.fatherName || existingStudent.fatherName,
              fatherPhone: mergePhoneInputs(existingStudent.fatherPhone, data.fatherPhone) || data.fatherPhone || existingStudent.fatherPhone,
              fatherCnic: data.fatherCnic || existingStudent.fatherCnic,
            }
          })
        } else {
          await tx.student.create({
            data: {
              name: data.name,
              classId: classRecord.id,
              section: data.section || '',
              registrationNumber: data.registrationNumber,
              rollNumber: data.rollNumber,
              fatherName: data.fatherName,
              fatherPhone: data.fatherPhone,
              fatherCnic: data.fatherCnic,
            }
          })
        }
      }
    }, {
      maxWait: 10000,
      timeout: 60000 // 60 seconds
    })

    revalidatePath('/dashboard')
    return { success: true, message: `Successfully registered ${validatedData.length} students.` }
  } catch (error: any) {
    console.error('Upload Roster Error:', error)
    const isPrisma = error?.name?.includes('Prisma') || error?.code?.startsWith('P')
    const safeError = isPrisma ? 'Database error occurred while processing roster.' : (error.message || 'An error occurred during upload')
    return { success: false, error: safeError }
  }
}

export async function deleteStudentAction(studentId: string) {
  try {
    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: { class: true }
    })
    
    if (!student) return { success: false, error: 'Student not found' }
    
    await requireSchoolOrTeacherAccess(student.class.name, student.classId)
    
    await prisma.student.delete({
      where: { id: studentId }
    })
    revalidatePath('/dashboard')
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

export async function getStudentsBySchool(schoolId: string) {
  const session = await auth()
  if (!session?.user) {
    throw new Error('Unauthorized: Authentication required.')
  }

  const callerSchoolId = session.user.role === 'school' ? session.user.id : session.user.schoolId
  if (callerSchoolId !== schoolId && session.user.role !== 'admin') {
    throw new Error('Forbidden: Access denied to this school roster.')
  }

  const students = await prisma.student.findMany({
    where: {
      class: {
        schoolId: schoolId
      }
    },
    include: {
      class: true
    },
    orderBy: [
      { class: { name: 'asc' } },
      { name: 'asc' }
    ]
  })

  // Deduplicate by classId and rollNumber
  const map = new Map<string, typeof students[0]>()
  for (const s of students) {
    const key = s.rollNumber ? `${s.classId}-${s.rollNumber.trim()}` : s.id
    if (map.has(key)) {
      const existing = map.get(key)!
      // Keep the longer name
      if (s.name.length > existing.name.length) {
        existing.name = s.name
      }
      if (!existing.registrationNumber && s.registrationNumber) existing.registrationNumber = s.registrationNumber
      if (!existing.fatherName && s.fatherName) existing.fatherName = s.fatherName
      if (s.fatherPhone) existing.fatherPhone = mergePhoneInputs(existing.fatherPhone, s.fatherPhone)
      if (!existing.fatherCnic && s.fatherCnic) existing.fatherCnic = s.fatherCnic
      if (!existing.section && s.section) existing.section = s.section
    } else {
      map.set(key, { ...s })
    }
  }

  const result = Array.from(map.values())
  result.sort((a, b) => {
    const classComp = a.class.name.localeCompare(b.class.name, undefined, { numeric: true })
    if (classComp !== 0) return classComp
    return compareRollNumbers(a.rollNumber, b.rollNumber, a.name, b.name)
  })

  return result
}

export async function editStudentAction(studentId: string, data: {
  name: string
  urduName?: string
  registrationNumber: string
  rollNumber: string
  section: string
  studyGroup?: string | null
  fatherName: string
  fatherPhone: string
  fatherCnic: string
}) {
  try {
    if (!studentId || typeof studentId !== 'string' || studentId.length > 100) {
      return { success: false, error: 'Invalid student ID.' }
    }

    const name = typeof data.name === 'string' ? data.name.trim() : ''
    const urduName = typeof data.urduName === 'string' ? data.urduName.trim() : ''
    const registrationNumber = typeof data.registrationNumber === 'string' ? data.registrationNumber.trim() : ''
    const rollNumber = typeof data.rollNumber === 'string' ? data.rollNumber.trim() : ''
    const section = typeof data.section === 'string' ? data.section.trim() : ''
    const fatherName = typeof data.fatherName === 'string' ? data.fatherName.trim() : ''
    const rawFatherPhone = typeof data.fatherPhone === 'string' ? data.fatherPhone.trim() : ''
    const fatherCnic = typeof data.fatherCnic === 'string' ? data.fatherCnic.trim() : ''
    const rawStudyGroup = typeof data.studyGroup === 'string' ? data.studyGroup.trim().toUpperCase() : ''
    const studyGroup = rawStudyGroup === 'A' || rawStudyGroup === 'B' || rawStudyGroup === 'C' ? rawStudyGroup : null

    if (!name || name.length > 100) {
      return { success: false, error: 'Student name is required and must not exceed 100 characters.' }
    }
    if (urduName.length > 100) return { success: false, error: 'Urdu name must not exceed 100 characters.' }
    if (registrationNumber.length > 50) return { success: false, error: 'Registration number must not exceed 50 characters.' }
    if (rollNumber.length > 50) return { success: false, error: 'Roll number must not exceed 50 characters.' }
    if (section.length > 20) return { success: false, error: 'Section must not exceed 20 characters.' }
    if (fatherName.length > 100) return { success: false, error: 'Father name must not exceed 100 characters.' }
    if (rawFatherPhone.length > 200) return { success: false, error: 'Contact phone numbers must not exceed 200 characters.' }
    if (fatherCnic.length > 30) return { success: false, error: 'Father CNIC must not exceed 30 characters.' }

    const formattedPhone = formatPhoneList(rawFatherPhone)
    const fatherPhone = formattedPhone || rawFatherPhone

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: { class: true }
    })
    
    if (!student) return { success: false, error: 'Student not found' }
    
    await requireSchoolOrTeacherAccess(student.class.name, student.classId)

    let swapMessage: string | null = null

    await prisma.$transaction(async (tx) => {
      // Check for roll number collision in the same class
      if (rollNumber && rollNumber !== student.rollNumber) {
        const conflict = await tx.student.findFirst({
          where: {
            classId: student.classId,
            rollNumber: rollNumber,
            id: { not: studentId }
          }
        })

        if (conflict) {
          // Displace conflicting student with temporary placeholder first
          const tempRoll = `__TMP_SWAP_${Date.now()}_${conflict.id}`
          await tx.student.update({
            where: { id: conflict.id },
            data: { rollNumber: tempRoll }
          })

          // Update current student to the desired rollNumber
          await tx.student.update({
            where: { id: studentId },
            data: {
              name,
              urduName: urduName || null,
              registrationNumber: registrationNumber || null,
              rollNumber: rollNumber || null,
              section: section || null,
              studyGroup,
              fatherName: fatherName || null,
              fatherPhone: fatherPhone || null,
              fatherCnic: fatherCnic || null,
            }
          })

          // Swap conflicting student to current student's previous roll number (or null)
          await tx.student.update({
            where: { id: conflict.id },
            data: { rollNumber: student.rollNumber || null }
          })

          swapMessage = `Roll number ${rollNumber} was swapped with student ${conflict.name}.`
          return
        }
      }

      // No conflict or rollNumber not changed
      await tx.student.update({
        where: { id: studentId },
        data: {
          name,
          urduName: urduName || null,
          registrationNumber: registrationNumber || null,
          rollNumber: rollNumber || null,
          section: section || null,
          studyGroup,
          fatherName: fatherName || null,
          fatherPhone: fatherPhone || null,
          fatherCnic: fatherCnic || null,
        }
      })
    })

    revalidatePath('/dashboard')
    return { 
      success: true, 
      message: swapMessage ? `Student updated. ${swapMessage}` : 'Student updated successfully.' 
    }
  } catch (e: any) {
    console.error('Edit student error:', e)
    return { success: false, error: e.message || 'Failed to update student.' }
  }
}

export async function renumberClassAction(className: string) {
  try {
    if (!className || typeof className !== 'string' || className.trim().length === 0 || className.length > 100) {
      return { success: false, error: 'Invalid class name.' }
    }

    const authRes = await requireSchoolOrTeacherAccess(className.trim())
    const schoolId = authRes.schoolId as string

    const targetClass = await prisma.class.findUnique({
      where: { name_schoolId: { name: className.trim(), schoolId: schoolId as string } }
    })

    if (!targetClass) {
      return { success: false, error: 'Class not found.' }
    }

    if (authRes.isTeacher) {
      if (!authRes.classIds.includes(targetClass.id)) {
        return { success: false, error: 'Forbidden: You cannot renumber students from a class you are not assigned to.' }
      }
    }

    const students = await prisma.student.findMany({
      where: { classId: targetClass.id }
    })

    if (students.length === 0) {
      return { success: false, error: 'No students found in this class to renumber.' }
    }

    // Sort students using natural numeric roll ordering (1, 2, 3...)
    students.sort((a, b) => compareRollNumbers(a.rollNumber, b.rollNumber, a.name, b.name))

    await prisma.$transaction(async (tx) => {
      const now = Date.now()
      // Phase 1: Set temporary placeholders to avoid unique constraint violations
      for (let i = 0; i < students.length; i++) {
        await tx.student.update({
          where: { id: students[i].id },
          data: { rollNumber: `__TMP_RENUM_${now}_${i}` }
        })
      }

      // Phase 2: Assign sequential roll numbers: 1, 2, 3, ... N
      for (let i = 0; i < students.length; i++) {
        await tx.student.update({
          where: { id: students[i].id },
          data: { rollNumber: String(i + 1) }
        })
      }
    }, {
      maxWait: 10000,
      timeout: 60000 // 60 seconds
    })

    revalidatePath('/dashboard')
    return { 
      success: true, 
      count: students.length,
      message: `Successfully renumbered ${students.length} students in ${className.trim()} sequentially (1 to ${students.length}).` 
    }
  } catch (e: any) {
    console.error('Renumber class error:', e)
    return { success: false, error: e.message || 'Failed to renumber class.' }
  }
}

export async function bulkMoveStudentsAction(studentIds: string[], targetClassName: string) {
  try {
    if (!Array.isArray(studentIds) || studentIds.length === 0 || studentIds.length > 500) {
      return { success: false, error: 'Please select between 1 and 500 students.' }
    }
    if (!targetClassName || typeof targetClassName !== 'string' || targetClassName.trim().length === 0 || targetClassName.length > 100) {
      return { success: false, error: 'Invalid target class name.' }
    }

    const authRes = await requireSchoolOrTeacherAccess(targetClassName.trim())
    const schoolId = authRes.schoolId as string

    if (authRes.isTeacher) {
      // Verify that all students being moved currently belong to classes this teacher is assigned to
      const unassignedStudents = await prisma.student.findMany({
        where: {
          id: { in: studentIds },
          class: {
            schoolId,
            id: { notIn: authRes.classIds }
          }
        },
        select: { id: true }
      })
      if (unassignedStudents.length > 0) {
        return {
          success: false,
          error: `Forbidden: You cannot move students from classes you are not assigned to.`
        }
      }
    }

    await prisma.$transaction(async (tx) => {
      // Find or create the target class
      const targetClass = await tx.class.upsert({
        where: { name_schoolId: { name: targetClassName.trim(), schoolId: schoolId as string } },
        update: {},
        create: { name: targetClassName.trim(), schoolId }
      })

      // Move all selected students to the new class ONLY if they belong to this school and caller's scope
      await tx.student.updateMany({
        where: {
          id: { in: studentIds },
          class: { 
            schoolId,
            ...(authRes.isTeacher ? { id: { in: authRes.classIds } } : {})
          }
        },
        data: {
          classId: targetClass.id
        }
      })
    })

    revalidatePath('/dashboard')
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

export async function toggleStudentVisibilityAction(studentId: string, isVisible: boolean) {
  try {
    if (!studentId || typeof studentId !== 'string' || studentId.length > 100) {
      return { success: false, error: 'Invalid student ID.' }
    }

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: { class: true }
    })
    
    if (!student) return { success: false, error: 'Student not found' }
    
    await requireSchoolOrTeacherAccess(student.class.name, student.classId)
    await prisma.student.update({
      where: { id: studentId },
      data: {
        showInLeaderboard: Boolean(isVisible)
      }
    })
    revalidatePath('/dashboard')
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

export async function bulkToggleVisibilityAction(studentIds: string[], isVisible: boolean) {
  if (!Array.isArray(studentIds) || studentIds.length === 0 || studentIds.length > 500) {
    return { success: false, error: 'Please select between 1 and 500 students.' }
  }

  try {
    const students = await prisma.student.findMany({
      where: { id: { in: studentIds } },
      include: { class: true }
    })
    
    if (students.length !== studentIds.length) {
      return { success: false, error: 'One or more selected students were not found.' }
    }

    for (const student of students) {
      await requireSchoolOrTeacherAccess(student.class.name, student.classId)
    }

    await prisma.student.updateMany({
      where: {
        id: { in: students.map(s => s.id) }
      },
      data: {
        showInLeaderboard: Boolean(isVisible)
      }
    })
    revalidatePath('/dashboard')
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

export async function setStudentStudyGroupAction(studentId: string, studyGroup: 'A' | 'B' | 'C' | null) {
  try {
    if (!studentId || typeof studentId !== 'string' || studentId.length > 100) {
      return { success: false, error: 'Invalid student ID.' }
    }
    const normalizedGroup = studyGroup === 'A' || studyGroup === 'B' || studyGroup === 'C' ? studyGroup : null

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: { class: true }
    })
    if (!student) return { success: false, error: 'Student not found' }

    await requireSchoolOrTeacherAccess(student.class.name, student.classId)
    await prisma.student.update({
      where: { id: studentId },
      data: { studyGroup: normalizedGroup }
    })
    revalidatePath('/dashboard')
    revalidatePath('/dashboard/roster')
    revalidatePath('/dashboard/uploads')
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

export async function bulkSetStudyGroupAction(studentIds: string[], studyGroup: 'A' | 'B' | 'C' | null) {
  if (!Array.isArray(studentIds) || studentIds.length === 0 || studentIds.length > 500) {
    return { success: false, error: 'Please select between 1 and 500 students.' }
  }
  const normalizedGroup = studyGroup === 'A' || studyGroup === 'B' || studyGroup === 'C' ? studyGroup : null

  try {
    const students = await prisma.student.findMany({
      where: { id: { in: studentIds } },
      include: { class: true }
    })

    if (students.length !== studentIds.length) {
      return { success: false, error: 'One or more selected students were not found.' }
    }

    for (const student of students) {
      await requireSchoolOrTeacherAccess(student.class.name, student.classId)
    }

    await prisma.student.updateMany({
      where: { id: { in: students.map(s => s.id) } },
      data: { studyGroup: normalizedGroup }
    })
    revalidatePath('/dashboard')
    revalidatePath('/dashboard/roster')
    revalidatePath('/dashboard/uploads')
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

export async function deleteAllStudentsInClassAction(className: string) {
  try {
    if (!className || typeof className !== 'string' || className.trim().length === 0 || className.length > 100) {
      return { success: false, error: 'Invalid class name.' }
    }

    const authRes = await requireSchoolOrTeacherAccess(className.trim())
    const schoolId = authRes.schoolId as string

    const targetClass = await prisma.class.findUnique({
      where: { name_schoolId: { name: className.trim(), schoolId: schoolId as string } }
    })

    if (!targetClass) {
      return { success: false, error: 'Class not found.' }
    }

    if (authRes.isTeacher) {
      if (!authRes.classIds.includes(targetClass.id)) {
        return { success: false, error: 'Forbidden: You cannot delete students from a class you are not assigned to.' }
      }
    }

    await prisma.student.deleteMany({
      where: {
        classId: targetClass.id
      }
    })

    revalidatePath('/dashboard')
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

export async function uploadSpecificClassRosterAction(formData: FormData) {
  const file = formData.get('file') as File | null;
  const className = formData.get('className') as string | null;

  if (!file || !className || className.trim() === '') {
    return { success: false, error: 'File and valid class name are required.' };
  }

  try {
    const authRes = await requireSchoolOrTeacherAccess(className.trim());
    const schoolId = authRes.schoolId as string;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const workbook = xlsx.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    const rawData = xlsx.utils.sheet_to_json(worksheet, { blankrows: false });
    const studentsToCreate = [];
    const DANGEROUS_KEYS = ['__proto__', 'constructor', 'prototype'];

    const targetClass = await prisma.class.upsert({
      where: { name_schoolId: { name: className.trim(), schoolId: schoolId as string } },
      update: {},
      create: { name: className.trim(), schoolId }
    });

    for (const rawRow of rawData as any[]) {
      const row: Record<string, any> = Object.create(null);
      for (const [key, value] of Object.entries(rawRow)) {
        const cleanKey = key.toLowerCase().trim();
        if (DANGEROUS_KEYS.includes(cleanKey)) continue;
        row[cleanKey] = value;
      }

      const findKey = (r: Record<string, any>, possibleKeys: string[]) => {
        const keys = Object.keys(r);
        return keys.find(k => possibleKeys.some(pk => k.includes(pk)));
      }

      const nameKey = findKey(row, ['name', 'student']);
      const rollNoKey = findKey(row, ['roll', 'r.no', 'registration', 'reg']);
      
      const name = nameKey ? String(row[nameKey]).trim() : '';
      const rollNumber = rollNoKey ? String(row[rollNoKey]).trim() : '';

      if (name) {
        studentsToCreate.push({
          name,
          rollNumber: rollNumber || null,
          classId: targetClass.id
        });
      }
    }

    if (studentsToCreate.length === 0) {
      return { success: false, error: 'No valid students found. Make sure your Excel sheet has a "Name" column.' };
    }

    await prisma.student.createMany({
      data: studentsToCreate,
      skipDuplicates: true
    });

    revalidatePath('/dashboard');
    return { success: true, message: `Successfully appended ${studentsToCreate.length} students to ${className}.` };

  } catch (error: any) {
    console.error('Fast Upload Error:', error);
    return { success: false, error: error.message || 'Failed to process the Excel file.' };
  }
}

export async function uploadContactsAction(formData: FormData, className: string) {
  try {
    const authRes = await requireSchoolOrTeacherAccess(className)
    if (!authRes) return { success: false, error: 'Unauthorized' }
    
    const file = formData.get('file') as File | null
    if (!file) return { success: false, error: 'No file provided' }
    if (file.size > 10 * 1024 * 1024) return { success: false, error: 'File size exceeds 10MB' }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const workbook = xlsx.read(buffer, { type: 'buffer' })
    const worksheet = workbook.Sheets[workbook.SheetNames[0]]
    const rawData = xlsx.utils.sheet_to_json(worksheet, { blankrows: false })
    
    let processed = 0
    let failed = 0
    
    await prisma.$transaction(async (tx) => {
      const classRecord = await tx.class.upsert({
        where: { name_schoolId: { name: className.trim(), schoolId: authRes.schoolId as string } },
        update: {},
        create: { name: className.trim(), schoolId: authRes.schoolId as string }
      })

      const DANGEROUS_KEYS = ['__proto__', 'constructor', 'prototype']
      for (const rawRow of rawData as any[]) {
        const row: Record<string, any> = Object.create(null)
        for (const [key, value] of Object.entries(rawRow)) {
          const cleanKey = key.toLowerCase().trim()
          if (DANGEROUS_KEYS.includes(cleanKey)) continue
          row[cleanKey] = value
        }

        const nameKey = findKey(row, ['name', 'student name', 'name of student'])
        const rollNoKey = findKey(row, ['roll no', 'roll number', 'r.no', 's.no'])
        const phoneValues = findAllMatchingValues(row, ['contact', 'phone', 'mobile', 'whatsapp', 'cell'])
        const mergedPhone = mergePhoneInputs(...phoneValues)
        
        if (!nameKey || !rollNoKey || !mergedPhone) {
          failed++
          continue
        }
        
        const rollNumber = String(row[rollNoKey]).trim()
        const name = String(row[nameKey]).trim()
        
        if (!rollNumber || !name) {
          failed++
          continue
        }

        const existing = await tx.student.findFirst({
          where: { classId: classRecord.id, rollNumber }
        })
        
        if (existing) {
          const finalPhone = mergePhoneInputs(existing.fatherPhone, mergedPhone) || mergedPhone
          await tx.student.update({
            where: { id: existing.id },
            data: { fatherPhone: finalPhone }
          })
        } else {
          await tx.student.create({
            data: {
              classId: classRecord.id,
              rollNumber,
              name,
              fatherPhone: mergedPhone
            }
          })
        }
        processed++
      }
    })
    
    return { success: true, message: `Successfully processed ${processed} contacts. Failed rows: ${failed}` }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function appendStudentToClassAction(className: string, name: string, rollNumber?: string, section?: string) {
  if (!className || className.trim() === '' || !name || name.trim() === '') {
    return { success: false, error: 'Class name and student name are required.' }
  }

  try {
    const authRes = await requireSchoolOrTeacherAccess(className.trim())
    const schoolId = authRes.schoolId as string

    const targetClass = await prisma.class.upsert({
      where: { name_schoolId: { name: className.trim(), schoolId } },
      update: {},
      create: { name: className.trim(), schoolId }
    })

    await prisma.student.create({
      data: {
        name: name.trim(),
        rollNumber: rollNumber && rollNumber.trim() !== '' ? rollNumber.trim() : null,
        section: section && section.trim() !== '' ? section.trim() : null,
        classId: targetClass.id
      }
    })

    revalidatePath('/dashboard')
    return { success: true, message: `Added ${name.trim()} to ${className.trim()}.` }
  } catch (error: any) {
    console.error('Append Student Error:', error)
    return { success: false, error: error.message || 'Failed to add student.' }
  }
}
