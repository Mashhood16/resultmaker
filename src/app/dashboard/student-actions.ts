'use server'

import * as xlsx from 'xlsx'
import { z } from 'zod'
import prisma from '@/lib/prisma'
import { auth } from '@/auth'
import { unstable_cache } from 'next/cache'
import { revalidatePath, revalidateTag } from 'next/cache'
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
  UrduName: z.string().optional().default(''),
  Gender: z.string().optional().default(''),
  DateOfBirth: z.string().optional().default(''),
  BloodGroup: z.string().optional().default(''),
  StudentCnic: z.string().optional().default(''),
  Religion: z.string().optional().default(''),
  Nationality: z.string().optional().default(''),
  StudentPhone: z.string().optional().default(''),
  StudentEmail: z.string().optional().default(''),
  Address: z.string().optional().default(''),
  City: z.string().optional().default(''),
  FatherName: z.string().optional().default(''),
  FatherPhone: z.string().optional().default(''),
  FatherCnic: z.string().optional().default(''),
  FatherOccupation: z.string().optional().default(''),
  MotherName: z.string().optional().default(''),
  MotherPhone: z.string().optional().default(''),
  MotherCnic: z.string().optional().default(''),
  MotherOccupation: z.string().optional().default(''),
  GuardianName: z.string().optional().default(''),
  GuardianPhone: z.string().optional().default(''),
  GuardianCnic: z.string().optional().default(''),
  GuardianRelation: z.string().optional().default(''),
  ParentEmail: z.string().optional().default(''),
  StudyGroup: z.string().optional().default(''),
  AdmissionDate: z.string().optional().default(''),
  PreviousSchool: z.string().optional().default(''),
  StudentType: z.string().optional().default(''),
  EmergencyContactName: z.string().optional().default(''),
  EmergencyContactPhone: z.string().optional().default(''),
  EmergencyContactRelation: z.string().optional().default(''),
  Allergies: z.string().optional().default(''),
  MedicalNotes: z.string().optional().default(''),
  PhotoUrl: z.string().optional().default(''),
  Remarks: z.string().optional().default(''),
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
      const urduNameKey = findKey(row, ['urdu name', 'urdu'])
      const genderKey = findKey(row, ['gender', 'sex'])
      const dobKey = findKey(row, ['date of birth', 'dob', 'birth date', 'birthday'])
      const bloodGroupKey = findKey(row, ['blood group', 'blood'])
      const studentCnicKey = findKey(row, ['student cnic', 'b-form', 'b form', 'student id card'])
      const religionKey = findKey(row, ['religion'])
      const nationalityKey = findKey(row, ['nationality'])
      const studentPhoneKey = findKey(row, ['student phone', 'student mobile', 'student contact', 'student cell'])
      const studentEmailKey = findKey(row, ['student email', 'student mail'])
      const addressKey = findKey(row, ['address', 'home address'])
      const cityKey = findKey(row, ['city'])
      const fatherNameKey = findKey(row, ['father name', "father's name", 'parent name'])
      const phoneValues = findAllMatchingValues(row, ['phone', 'contact', 'mobile', 'whatsapp', 'cell'])
      const mergedPhone = mergePhoneInputs(...phoneValues)
      const fatherCnicKey = findKey(row, ['father cnic', 'parent cnic', 'father id card'])
      const fatherOccupationKey = findKey(row, ['father occupation', 'father job', 'parent occupation'])
      const motherNameKey = findKey(row, ['mother name', "mother's name"])
      const motherPhoneKey = findKey(row, ['mother phone', 'mother mobile', 'mother contact'])
      const motherCnicKey = findKey(row, ['mother cnic', 'mother id card'])
      const motherOccupationKey = findKey(row, ['mother occupation', 'mother job'])
      const guardianNameKey = findKey(row, ['guardian name'])
      const guardianPhoneKey = findKey(row, ['guardian phone', 'guardian mobile', 'guardian contact'])
      const guardianCnicKey = findKey(row, ['guardian cnic'])
      const guardianRelationKey = findKey(row, ['guardian relation'])
      const parentEmailKey = findKey(row, ['parent email', 'father email', 'mother email'])
      const studyGroupKey = findKey(row, ['study group', 'group'])
      const admissionDateKey = findKey(row, ['admission date', 'admitted on'])
      const previousSchoolKey = findKey(row, ['previous school', 'last school'])
      const studentTypeKey = findKey(row, ['student type', 'type'])
      const emergencyNameKey = findKey(row, ['emergency contact name', 'emergency name'])
      const emergencyPhoneKey = findKey(row, ['emergency phone', 'emergency contact phone', 'emergency mobile'])
      const emergencyRelationKey = findKey(row, ['emergency relation'])
      const allergiesKey = findKey(row, ['allergies', 'allergy'])
      const medicalNotesKey = findKey(row, ['medical notes', 'medical', 'health notes'])
      const photoUrlKey = findKey(row, ['photo url', 'photo', 'image url'])
      const remarksKey = findKey(row, ['remarks', 'notes', 'comments'])

      const parsedRow = rosterRowSchema.safeParse({
        Name: nameKey ? String(row[nameKey]) : undefined,
        ClassName: classKey ? String(row[classKey]) : (defaultClassName || ''),
        RegistrationNumber: regNoKey ? String(row[regNoKey]) : '',
        RollNumber: rollNoKey ? String(row[rollNoKey]) : '',
        Section: sectionKey ? String(row[sectionKey]) : '',
        UrduName: urduNameKey ? String(row[urduNameKey]) : '',
        Gender: genderKey ? String(row[genderKey]) : '',
        DateOfBirth: dobKey ? String(row[dobKey]) : '',
        BloodGroup: bloodGroupKey ? String(row[bloodGroupKey]) : '',
        StudentCnic: studentCnicKey ? String(row[studentCnicKey]) : '',
        Religion: religionKey ? String(row[religionKey]) : '',
        Nationality: nationalityKey ? String(row[nationalityKey]) : '',
        StudentPhone: studentPhoneKey ? String(row[studentPhoneKey]) : '',
        StudentEmail: studentEmailKey ? String(row[studentEmailKey]) : '',
        Address: addressKey ? String(row[addressKey]) : '',
        City: cityKey ? String(row[cityKey]) : '',
        FatherName: fatherNameKey ? String(row[fatherNameKey]) : '',
        FatherPhone: mergedPhone || '',
        FatherCnic: fatherCnicKey ? String(row[fatherCnicKey]) : '',
        FatherOccupation: fatherOccupationKey ? String(row[fatherOccupationKey]) : '',
        MotherName: motherNameKey ? String(row[motherNameKey]) : '',
        MotherPhone: motherPhoneKey ? String(row[motherPhoneKey]) : '',
        MotherCnic: motherCnicKey ? String(row[motherCnicKey]) : '',
        MotherOccupation: motherOccupationKey ? String(row[motherOccupationKey]) : '',
        GuardianName: guardianNameKey ? String(row[guardianNameKey]) : '',
        GuardianPhone: guardianPhoneKey ? String(row[guardianPhoneKey]) : '',
        GuardianCnic: guardianCnicKey ? String(row[guardianCnicKey]) : '',
        GuardianRelation: guardianRelationKey ? String(row[guardianRelationKey]) : '',
        ParentEmail: parentEmailKey ? String(row[parentEmailKey]) : '',
        StudyGroup: studyGroupKey ? String(row[studyGroupKey]) : '',
        AdmissionDate: admissionDateKey ? String(row[admissionDateKey]) : '',
        PreviousSchool: previousSchoolKey ? String(row[previousSchoolKey]) : '',
        StudentType: studentTypeKey ? String(row[studentTypeKey]) : '',
        EmergencyContactName: emergencyNameKey ? String(row[emergencyNameKey]) : '',
        EmergencyContactPhone: emergencyPhoneKey ? String(row[emergencyPhoneKey]) : '',
        EmergencyContactRelation: emergencyRelationKey ? String(row[emergencyRelationKey]) : '',
        Allergies: allergiesKey ? String(row[allergiesKey]) : '',
        MedicalNotes: medicalNotesKey ? String(row[medicalNotesKey]) : '',
        PhotoUrl: photoUrlKey ? String(row[photoUrlKey]) : '',
        Remarks: remarksKey ? String(row[remarksKey]) : '',
      })

      if (parsedRow.success && parsedRow.data.ClassName.trim()) {
        const d = parsedRow.data
        const parseDate = (v: string) => v && !isNaN(Date.parse(v)) ? new Date(v) : null
        validatedData.push({
          name: d.Name.trim(),
          className: d.ClassName.trim(),
          registrationNumber: d.RegistrationNumber.trim() || null,
          rollNumber: d.RollNumber.trim() || null,
          section: d.Section.trim() || null,
          urduName: d.UrduName.trim() || null,
          gender: d.Gender.trim() || null,
          dateOfBirth: parseDate(d.DateOfBirth.trim()),
          bloodGroup: d.BloodGroup.trim() || null,
          studentCnic: d.StudentCnic.trim() || null,
          religion: d.Religion.trim() || null,
          nationality: d.Nationality.trim() || null,
          studentPhone: d.StudentPhone.trim() || null,
          studentEmail: d.StudentEmail.trim() || null,
          address: d.Address.trim() || null,
          city: d.City.trim() || null,
          fatherName: d.FatherName.trim() || null,
          fatherPhone: d.FatherPhone.trim() || null,
          fatherCnic: d.FatherCnic.trim() || null,
          fatherOccupation: d.FatherOccupation.trim() || null,
          motherName: d.MotherName.trim() || null,
          motherPhone: d.MotherPhone.trim() || null,
          motherCnic: d.MotherCnic.trim() || null,
          motherOccupation: d.MotherOccupation.trim() || null,
          guardianName: d.GuardianName.trim() || null,
          guardianPhone: d.GuardianPhone.trim() || null,
          guardianCnic: d.GuardianCnic.trim() || null,
          guardianRelation: d.GuardianRelation.trim() || null,
          parentEmail: d.ParentEmail.trim() || null,
          studyGroup: d.StudyGroup.trim() || null,
          admissionDate: parseDate(d.AdmissionDate.trim()),
          previousSchool: d.PreviousSchool.trim() || null,
          studentType: d.StudentType.trim() || null,
          emergencyContactName: d.EmergencyContactName.trim() || null,
          emergencyContactPhone: d.EmergencyContactPhone.trim() || null,
          emergencyContactRelation: d.EmergencyContactRelation.trim() || null,
          allergies: d.Allergies.trim() || null,
          medicalNotes: d.MedicalNotes.trim() || null,
          photoUrl: d.PhotoUrl.trim() || null,
          remarks: d.Remarks.trim() || null,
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
      const counterCache = new Map<string, { nextRoll: number; nextReg: number }>()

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
        if (!counterCache.has(classRecord.id)) {
          const ex = await tx.student.findMany({ where: { classId: classRecord.id }, select: { rollNumber: true, registrationNumber: true } })
          let maxRoll = 0, maxReg = 0
          for (const s of ex) {
            const rn = parseInt(s.rollNumber || '', 10)
            if (!isNaN(rn) && rn > maxRoll) maxRoll = rn
            const m = (s.registrationNumber || '').match(/(\d+)/)
            if (m) { const n = parseInt(m[1], 10); if (n > maxReg) maxReg = n }
          }
          counterCache.set(classRecord.id, { nextRoll: maxRoll + 1, nextReg: maxReg + 1 })
        }

        const counter = counterCache.get(classRecord.id)!
        if (!data.rollNumber) {
          data.rollNumber = String(counter.nextRoll++)
        } else {
          const rn = parseInt(data.rollNumber, 10)
          if (!isNaN(rn) && rn >= counter.nextRoll) counter.nextRoll = rn + 1
        }
        if (!data.registrationNumber) {
          data.registrationNumber = `REG-${String(counter.nextReg++).padStart(4, '0')}`
        } else {
          const m = String(data.registrationNumber).match(/(\d+)/)
          if (m) { const n = parseInt(m[1], 10); if (n >= counter.nextReg) counter.nextReg = n + 1 }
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

        const mergedData = {
          urduName: data.urduName ?? existingStudent?.urduName ?? null,
          gender: data.gender ?? existingStudent?.gender ?? null,
          dateOfBirth: data.dateOfBirth ?? existingStudent?.dateOfBirth ?? null,
          bloodGroup: data.bloodGroup ?? existingStudent?.bloodGroup ?? null,
          studentCnic: data.studentCnic ?? existingStudent?.studentCnic ?? null,
          religion: data.religion ?? existingStudent?.religion ?? null,
          nationality: data.nationality ?? existingStudent?.nationality ?? null,
          studentPhone: data.studentPhone ?? existingStudent?.studentPhone ?? null,
          studentEmail: data.studentEmail ?? existingStudent?.studentEmail ?? null,
          address: data.address ?? existingStudent?.address ?? null,
          city: data.city ?? existingStudent?.city ?? null,
          fatherOccupation: data.fatherOccupation ?? existingStudent?.fatherOccupation ?? null,
          motherName: data.motherName ?? existingStudent?.motherName ?? null,
          motherPhone: data.motherPhone ?? existingStudent?.motherPhone ?? null,
          motherCnic: data.motherCnic ?? existingStudent?.motherCnic ?? null,
          motherOccupation: data.motherOccupation ?? existingStudent?.motherOccupation ?? null,
          guardianName: data.guardianName ?? existingStudent?.guardianName ?? null,
          guardianPhone: data.guardianPhone ?? existingStudent?.guardianPhone ?? null,
          guardianCnic: data.guardianCnic ?? existingStudent?.guardianCnic ?? null,
          guardianRelation: data.guardianRelation ?? existingStudent?.guardianRelation ?? null,
          parentEmail: data.parentEmail ?? existingStudent?.parentEmail ?? null,
          studyGroup: data.studyGroup ?? existingStudent?.studyGroup ?? null,
          admissionDate: data.admissionDate ?? existingStudent?.admissionDate ?? null,
          previousSchool: data.previousSchool ?? existingStudent?.previousSchool ?? null,
          studentType: data.studentType ?? existingStudent?.studentType ?? null,
          emergencyContactName: data.emergencyContactName ?? existingStudent?.emergencyContactName ?? null,
          emergencyContactPhone: data.emergencyContactPhone ?? existingStudent?.emergencyContactPhone ?? null,
          emergencyContactRelation: data.emergencyContactRelation ?? existingStudent?.emergencyContactRelation ?? null,
          allergies: data.allergies ?? existingStudent?.allergies ?? null,
          medicalNotes: data.medicalNotes ?? existingStudent?.medicalNotes ?? null,
          photoUrl: data.photoUrl ?? existingStudent?.photoUrl ?? null,
          remarks: data.remarks ?? existingStudent?.remarks ?? null,
        }
        if (existingStudent) {
          await tx.student.update({
            where: { id: existingStudent.id },
            data: {
              name: data.name.length > existingStudent.name.length ? data.name : existingStudent.name,
              registrationNumber: data.registrationNumber || existingStudent.registrationNumber,
              rollNumber: data.rollNumber || existingStudent.rollNumber,
              section: data.section || existingStudent.section,
              fatherName: data.fatherName || existingStudent.fatherName,
              fatherPhone: mergePhoneInputs(existingStudent.fatherPhone, data.fatherPhone) || data.fatherPhone || existingStudent.fatherPhone,
              fatherCnic: data.fatherCnic || existingStudent.fatherCnic,
              ...mergedData,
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
              ...mergedData,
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

  return getCachedStudentsBySchoolData(schoolId)
}

const getCachedStudentsBySchoolData = unstable_cache(
  async (schoolId: string) => {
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
      if (!existing.urduName && s.urduName) existing.urduName = s.urduName
      if (!existing.gender && s.gender) existing.gender = s.gender
      if (!existing.dateOfBirth && s.dateOfBirth) existing.dateOfBirth = s.dateOfBirth
      if (!existing.bloodGroup && s.bloodGroup) existing.bloodGroup = s.bloodGroup
      if (!existing.studentCnic && s.studentCnic) existing.studentCnic = s.studentCnic
      if (!existing.religion && s.religion) existing.religion = s.religion
      if (!existing.nationality && s.nationality) existing.nationality = s.nationality
      if (!existing.studentPhone && s.studentPhone) existing.studentPhone = s.studentPhone
      if (!existing.studentEmail && s.studentEmail) existing.studentEmail = s.studentEmail
      if (!existing.address && s.address) existing.address = s.address
      if (!existing.city && s.city) existing.city = s.city
      if (!existing.fatherOccupation && s.fatherOccupation) existing.fatherOccupation = s.fatherOccupation
      if (!existing.motherName && s.motherName) existing.motherName = s.motherName
      if (s.motherPhone) existing.motherPhone = mergePhoneInputs(existing.motherPhone, s.motherPhone)
      if (!existing.motherCnic && s.motherCnic) existing.motherCnic = s.motherCnic
      if (!existing.motherOccupation && s.motherOccupation) existing.motherOccupation = s.motherOccupation
      if (!existing.guardianName && s.guardianName) existing.guardianName = s.guardianName
      if (s.guardianPhone) existing.guardianPhone = mergePhoneInputs(existing.guardianPhone, s.guardianPhone)
      if (!existing.guardianCnic && s.guardianCnic) existing.guardianCnic = s.guardianCnic
      if (!existing.guardianRelation && s.guardianRelation) existing.guardianRelation = s.guardianRelation
      if (!existing.parentEmail && s.parentEmail) existing.parentEmail = s.parentEmail
      if (!existing.studyGroup && s.studyGroup) existing.studyGroup = s.studyGroup
      if (!existing.admissionDate && s.admissionDate) existing.admissionDate = s.admissionDate
      if (!existing.previousSchool && s.previousSchool) existing.previousSchool = s.previousSchool
      if (!existing.studentType && s.studentType) existing.studentType = s.studentType
      if (!existing.emergencyContactName && s.emergencyContactName) existing.emergencyContactName = s.emergencyContactName
      if (s.emergencyContactPhone) existing.emergencyContactPhone = mergePhoneInputs(existing.emergencyContactPhone, s.emergencyContactPhone)
      if (!existing.emergencyContactRelation && s.emergencyContactRelation) existing.emergencyContactRelation = s.emergencyContactRelation
      if (!existing.allergies && s.allergies) existing.allergies = s.allergies
      if (!existing.medicalNotes && s.medicalNotes) existing.medicalNotes = s.medicalNotes
      if (!existing.photoUrl && s.photoUrl) existing.photoUrl = s.photoUrl
      if (!existing.remarks && s.remarks) existing.remarks = s.remarks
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
  },
  ['roster-students'],
  { revalidate: 60, tags: ['roster'] }
)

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
  gender?: string
  dateOfBirth?: string
  bloodGroup?: string
  studentCnic?: string
  religion?: string
  nationality?: string
  studentPhone?: string
  studentEmail?: string
  address?: string
  city?: string
  fatherOccupation?: string
  motherName?: string
  motherPhone?: string
  motherCnic?: string
  motherOccupation?: string
  guardianName?: string
  guardianPhone?: string
  guardianCnic?: string
  guardianRelation?: string
  parentEmail?: string
  admissionDate?: string
  previousSchool?: string
  studentType?: string
  emergencyContactName?: string
  emergencyContactPhone?: string
  emergencyContactRelation?: string
  allergies?: string
  medicalNotes?: string
  photoUrl?: string
  remarks?: string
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
    const gender = typeof data.gender === 'string' ? data.gender.trim() : ''
    const dateOfBirthRaw = typeof data.dateOfBirth === 'string' ? data.dateOfBirth.trim() : ''
    const dateOfBirth = dateOfBirthRaw && !isNaN(Date.parse(dateOfBirthRaw)) ? new Date(dateOfBirthRaw) : null
    const bloodGroup = typeof data.bloodGroup === 'string' ? data.bloodGroup.trim() : ''
    const studentCnic = typeof data.studentCnic === 'string' ? data.studentCnic.trim() : ''
    const religion = typeof data.religion === 'string' ? data.religion.trim() : ''
    const nationality = typeof data.nationality === 'string' ? data.nationality.trim() : ''
    const studentPhone = typeof data.studentPhone === 'string' ? data.studentPhone.trim() : ''
    const studentEmail = typeof data.studentEmail === 'string' ? data.studentEmail.trim() : ''
    const address = typeof data.address === 'string' ? data.address.trim() : ''
    const city = typeof data.city === 'string' ? data.city.trim() : ''
    const fatherOccupation = typeof data.fatherOccupation === 'string' ? data.fatherOccupation.trim() : ''
    const motherName = typeof data.motherName === 'string' ? data.motherName.trim() : ''
    const motherPhone = typeof data.motherPhone === 'string' ? data.motherPhone.trim() : ''
    const motherCnic = typeof data.motherCnic === 'string' ? data.motherCnic.trim() : ''
    const motherOccupation = typeof data.motherOccupation === 'string' ? data.motherOccupation.trim() : ''
    const guardianName = typeof data.guardianName === 'string' ? data.guardianName.trim() : ''
    const guardianPhone = typeof data.guardianPhone === 'string' ? data.guardianPhone.trim() : ''
    const guardianCnic = typeof data.guardianCnic === 'string' ? data.guardianCnic.trim() : ''
    const guardianRelation = typeof data.guardianRelation === 'string' ? data.guardianRelation.trim() : ''
    const parentEmail = typeof data.parentEmail === 'string' ? data.parentEmail.trim() : ''
    const admissionDateRaw = typeof data.admissionDate === 'string' ? data.admissionDate.trim() : ''
    const admissionDate = admissionDateRaw && !isNaN(Date.parse(admissionDateRaw)) ? new Date(admissionDateRaw) : null
    const previousSchool = typeof data.previousSchool === 'string' ? data.previousSchool.trim() : ''
    const studentType = typeof data.studentType === 'string' ? data.studentType.trim() : ''
    const emergencyContactName = typeof data.emergencyContactName === 'string' ? data.emergencyContactName.trim() : ''
    const emergencyContactPhone = typeof data.emergencyContactPhone === 'string' ? data.emergencyContactPhone.trim() : ''
    const emergencyContactRelation = typeof data.emergencyContactRelation === 'string' ? data.emergencyContactRelation.trim() : ''
    const allergies = typeof data.allergies === 'string' ? data.allergies.trim() : ''
    const medicalNotes = typeof data.medicalNotes === 'string' ? data.medicalNotes.trim() : ''
    const photoUrl = typeof data.photoUrl === 'string' ? data.photoUrl.trim() : ''
    const remarks = typeof data.remarks === 'string' ? data.remarks.trim() : ''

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
              gender: gender || null,
              dateOfBirth,
              bloodGroup: bloodGroup || null,
              studentCnic: studentCnic || null,
              religion: religion || null,
              nationality: nationality || null,
              studentPhone: studentPhone || null,
              studentEmail: studentEmail || null,
              address: address || null,
              city: city || null,
              fatherOccupation: fatherOccupation || null,
              motherName: motherName || null,
              motherPhone: motherPhone || null,
              motherCnic: motherCnic || null,
              motherOccupation: motherOccupation || null,
              guardianName: guardianName || null,
              guardianPhone: guardianPhone || null,
              guardianCnic: guardianCnic || null,
              guardianRelation: guardianRelation || null,
              parentEmail: parentEmail || null,
              admissionDate,
              previousSchool: previousSchool || null,
              studentType: studentType || null,
              emergencyContactName: emergencyContactName || null,
              emergencyContactPhone: emergencyContactPhone || null,
              emergencyContactRelation: emergencyContactRelation || null,
              allergies: allergies || null,
              medicalNotes: medicalNotes || null,
              photoUrl: photoUrl || null,
              remarks: remarks || null,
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
    revalidateTag('roster')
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
    revalidateTag('roster')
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

export async function bulkUpdateRollNumbersAction(className: string, updates: { studentId: string; rollNumber: string }[]) {
  try {
    if (!className || typeof className !== 'string' || className.trim().length === 0 || className.length > 100) {
      return { success: false, error: 'Invalid class name.' }
    }
    if (!Array.isArray(updates) || updates.length === 0 || updates.length > 1000) {
      return { success: false, error: 'Please provide between 1 and 1000 roll number updates.' }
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
        return { success: false, error: 'Forbidden: You cannot edit roll numbers for a class you are not assigned to.' }
      }
    }

    const studentIds = updates.map(u => u.studentId)
    const students = await prisma.student.findMany({
      where: { id: { in: studentIds }, classId: targetClass.id },
      select: { id: true }
    })
    if (students.length !== updates.length) {
      return { success: false, error: 'One or more students were not found in this class.' }
    }

    // Validate that no two updates share the same non-empty roll number.
    const seenRolls = new Set<string>()
    for (const u of updates) {
      const rn = typeof u.rollNumber === 'string' ? u.rollNumber.trim() : ''
      if (!rn) continue
      if (seenRolls.has(rn)) {
        return { success: false, error: `Duplicate roll number "${rn}" in the edited list.` }
      }
      seenRolls.add(rn)
    }

    // Validate that a new roll number is not already used by a student in this
    // class who is not part of this update (and therefore keeps that roll number).
    const classStudents = await prisma.student.findMany({
      where: { classId: targetClass.id },
      select: { id: true, rollNumber: true }
    })
    const updatingIds = new Set(studentIds)
    for (const u of updates) {
      const rn = typeof u.rollNumber === 'string' ? u.rollNumber.trim() : ''
      if (!rn) continue
      const conflict = classStudents.find(
        s => s.id !== u.studentId && !updatingIds.has(s.id) && (s.rollNumber || '').trim() === rn
      )
      if (conflict) {
        return { success: false, error: `Roll number "${rn}" is already used by another student in this class.` }
      }
    }

    await prisma.$transaction(async (tx) => {
      const now = Date.now()
      // Phase 1: move every updated student to a unique temporary roll number.
      // This avoids unique-constraint violations when roll numbers are swapped
      // or reordered within the same class.
      for (let i = 0; i < updates.length; i++) {
        await tx.student.update({
          where: { id: updates[i].studentId },
          data: { rollNumber: `__TMP_BULKROLL_${now}_${i}_${updates[i].studentId}` }
        })
      }

      // Phase 2: write the final roll numbers.
      for (const u of updates) {
        const rn = typeof u.rollNumber === 'string' ? u.rollNumber.trim() : ''
        await tx.student.update({
          where: { id: u.studentId },
          data: { rollNumber: rn || null }
        })
      }
    })

    revalidatePath('/dashboard')
    return { success: true, message: `Successfully updated roll numbers for ${updates.length} students.` }
  } catch (e: any) {
    console.error('Bulk update roll numbers error:', e)
    return { success: false, error: e.message || 'Failed to update roll numbers.' }
  }
}

export async function appendStudentToClassAction(className: string, data: {
  name: string
  rollNumber?: string
  registrationNumber?: string
  section?: string
  urduName?: string
  gender?: string
  dateOfBirth?: string
  bloodGroup?: string
  studentCnic?: string
  religion?: string
  nationality?: string
  studentPhone?: string
  studentEmail?: string
  address?: string
  city?: string
  fatherName?: string
  fatherPhone?: string
  fatherCnic?: string
  fatherOccupation?: string
  motherName?: string
  motherPhone?: string
  motherCnic?: string
  motherOccupation?: string
  guardianName?: string
  guardianPhone?: string
  guardianCnic?: string
  guardianRelation?: string
  parentEmail?: string
  studyGroup?: string
  admissionDate?: string
  previousSchool?: string
  studentType?: string
  emergencyContactName?: string
  emergencyContactPhone?: string
  emergencyContactRelation?: string
  allergies?: string
  medicalNotes?: string
  photoUrl?: string
  remarks?: string
}) {
  if (!className || className.trim() === '' || !data?.name || data.name.trim() === '') {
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

    const parseDate = (v?: string) => v && v.trim() && !isNaN(Date.parse(v)) ? new Date(v) : null

    // Auto-generate roll number and registration number if missing
    const existingStudents = await prisma.student.findMany({ where: { classId: targetClass.id }, select: { rollNumber: true, registrationNumber: true } })
    let maxRoll = 0
    let maxReg = 0
    for (const s of existingStudents) {
      const rn = parseInt(s.rollNumber || '', 10)
      if (!isNaN(rn) && rn > maxRoll) maxRoll = rn
      const m = (s.registrationNumber || '').match(/(\d+)/)
      if (m) { const n = parseInt(m[1], 10); if (n > maxReg) maxReg = n }
    }
    const finalRollNumber = data.rollNumber && data.rollNumber.trim() !== '' ? data.rollNumber.trim() : String(maxRoll + 1)
    const finalRegistrationNumber = data.registrationNumber && data.registrationNumber.trim() !== '' ? data.registrationNumber.trim() : `REG-${String(maxReg + 1).padStart(4, '0')}`

    await prisma.student.create({
      data: {
        name: data.name.trim(),
        rollNumber: finalRollNumber,
        registrationNumber: finalRegistrationNumber,
        section: data.section && data.section.trim() !== '' ? data.section.trim() : null,
        urduName: data.urduName?.trim() || null,
        gender: data.gender?.trim() || null,
        dateOfBirth: parseDate(data.dateOfBirth),
        bloodGroup: data.bloodGroup?.trim() || null,
        studentCnic: data.studentCnic?.trim() || null,
        religion: data.religion?.trim() || null,
        nationality: data.nationality?.trim() || null,
        studentPhone: data.studentPhone?.trim() || null,
        studentEmail: data.studentEmail?.trim() || null,
        address: data.address?.trim() || null,
        city: data.city?.trim() || null,
        fatherName: data.fatherName?.trim() || null,
        fatherPhone: data.fatherPhone?.trim() || null,
        fatherCnic: data.fatherCnic?.trim() || null,
        fatherOccupation: data.fatherOccupation?.trim() || null,
        motherName: data.motherName?.trim() || null,
        motherPhone: data.motherPhone?.trim() || null,
        motherCnic: data.motherCnic?.trim() || null,
        motherOccupation: data.motherOccupation?.trim() || null,
        guardianName: data.guardianName?.trim() || null,
        guardianPhone: data.guardianPhone?.trim() || null,
        guardianCnic: data.guardianCnic?.trim() || null,
        guardianRelation: data.guardianRelation?.trim() || null,
        parentEmail: data.parentEmail?.trim() || null,
        studyGroup: data.studyGroup?.trim() || null,
        admissionDate: parseDate(data.admissionDate),
        previousSchool: data.previousSchool?.trim() || null,
        studentType: data.studentType?.trim() || null,
        emergencyContactName: data.emergencyContactName?.trim() || null,
        emergencyContactPhone: data.emergencyContactPhone?.trim() || null,
        emergencyContactRelation: data.emergencyContactRelation?.trim() || null,
        allergies: data.allergies?.trim() || null,
        medicalNotes: data.medicalNotes?.trim() || null,
        photoUrl: data.photoUrl?.trim() || null,
        remarks: data.remarks?.trim() || null,
        classId: targetClass.id
      }
    })

    revalidatePath('/dashboard')
    return { success: true, message: `Added ${data.name.trim()} to ${className.trim()}.` }
  } catch (error: any) {
    console.error('Append Student Error:', error)
    return { success: false, error: error.message || 'Failed to add student.' }
  }
}
