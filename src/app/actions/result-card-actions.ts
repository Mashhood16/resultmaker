'use server'

import prisma from '@/lib/prisma'
import { auth } from '@/auth'
import { extractPhoneNumbers } from '@/lib/phone-utils'
import { resolveMessageSenderName, getSchoolMessageTemplates, formatMessageTemplate } from '@/lib/message-templates'
import { logAudit } from '@/lib/audit'
import { unstable_cache } from 'next/cache'

export type ComprehensiveSubjectScore = {
  subjectId: string
  subjectName: string
  rawObtained: number
  rawTotal: number
  isAbsent: boolean
}

export type ComprehensiveTestScore = {
  testName: string
  rawObtained: number
  rawTotal: number
  percentage: number
  isAbsent: boolean
}

export type ComprehensiveRawScore = {
  subjectName: string
  testName: string
  obtained: number
  total: number
  percentage: number
  isAbsent: boolean
}

export type ComprehensiveStudentScore = {
  studentId: string
  rollNumber: string | null
  name: string
  section: string | null
  classId: string
  className: string
  subjects: ComprehensiveSubjectScore[]
  tests: ComprehensiveTestScore[]
  rawScores: ComprehensiveRawScore[]
}

export async function fetchComprehensiveScores(
  classId: string,
  studentIds: string[],
  selectedTests: string[],
  selectedSubjects?: string[]
): Promise<ComprehensiveStudentScore[]> {
  if (!classId || typeof classId !== 'string' || classId.length > 100) {
    throw new Error('Invalid class ID')
  }

  if (!Array.isArray(studentIds) || studentIds.length === 0 || studentIds.length > 500) {
    throw new Error('Please select between 1 and 500 students.')
  }

  if (!Array.isArray(selectedTests) || selectedTests.length === 0 || selectedTests.length > 100) {
    throw new Error('Please select between 1 and 100 tests.')
  }

  if (selectedSubjects && (!Array.isArray(selectedSubjects) || selectedSubjects.length > 100)) {
    throw new Error('Invalid subject filter list.')
  }

  const session = await auth()
  let schoolId: string | undefined

  if (session?.user) {
    const role = session.user.role
    if (role === 'admin') throw new Error('Forbidden: Access denied')

    if (role === 'school') {
      schoolId = session.user.id
    } else if (role === 'teacher' || role === 'student') {
      schoolId = session.user.schoolId
      if (!session.user.classIds?.includes(classId)) {
        throw new Error('Forbidden: You do not have access to this class')
      }
    }
  } else {
    // Public unauthenticated access for shared public leaderboard
    const classRecord = await prisma.class.findUnique({
      where: { id: classId },
      select: { id: true, schoolId: true }
    })
    if (!classRecord) throw new Error('Class not found')
    schoolId = classRecord.schoolId
  }

  if (!schoolId) throw new Error('School context not found')

  // Fetch the students with their scores for the selected tests and subjects
  const students = await prisma.student.findMany({
    where: {
      id: { in: studentIds },
      classId: classId,
      class: { schoolId },
      // For public unauthenticated requests or students, only include students visible in leaderboard
      ...(!session?.user || session.user.role === 'student' ? { showInLeaderboard: true } : {})
    },
    include: {
      class: true,
      scores: {
        where: {
          testName: { in: selectedTests },
          ...(selectedSubjects && selectedSubjects.length > 0 ? { subject: { name: { in: selectedSubjects } } } : {})
        },
        include: {
          subject: true
        }
      }
    },
    orderBy: [
      { section: 'asc' },
      { name: 'asc' }
    ]
  })

  return students.map(student => {
    // Group scores by subject
    const subjectMap = new Map<string, { subjectName: string, obtained: number, total: number, absences: number, totalTests: number }>()

    // Group scores by testName
    const testMap = new Map<string, { testName: string, obtained: number, total: number, absences: number, count: number }>()

    student.scores.forEach(score => {
      // Subject-level aggregation
      if (!subjectMap.has(score.subjectId)) {
        subjectMap.set(score.subjectId, {
          subjectName: score.subject.name,
          obtained: 0,
          total: 0,
          absences: 0,
          totalTests: 0
        })
      }
      
      const subj = subjectMap.get(score.subjectId)!
      subj.totalTests += 1
      subj.obtained += score.marksObtained
      subj.total += score.totalMarks
      if (score.isAbsent) subj.absences += 1

      // Test-level aggregation across selected subjects
      if (!testMap.has(score.testName)) {
        testMap.set(score.testName, {
          testName: score.testName,
          obtained: 0,
          total: 0,
          absences: 0,
          count: 0
        })
      }

      const t = testMap.get(score.testName)!
      t.count += 1
      t.obtained += score.marksObtained
      t.total += score.totalMarks
      if (score.isAbsent) t.absences += 1
    })

    const subjects = Array.from(subjectMap.entries()).map(([subjectId, data]) => ({
      subjectId,
      subjectName: data.subjectName,
      rawObtained: data.obtained,
      rawTotal: data.total,
      isAbsent: data.totalTests > 0 && data.absences === data.totalTests 
    }))

    // Build test scores matching the exact ordering of selectedTests
    const tests = selectedTests.map(testName => {
      const data = testMap.get(testName)
      if (!data) {
        return {
          testName,
          rawObtained: 0,
          rawTotal: 0,
          percentage: 0,
          isAbsent: true
        }
      }
      return {
        testName,
        rawObtained: data.obtained,
        rawTotal: data.total,
        percentage: data.total > 0 ? Number(((data.obtained / data.total) * 100).toFixed(2)) : 0,
        isAbsent: data.count > 0 && data.absences === data.count
      }
    })

    const rawScores = student.scores.map(score => ({
      subjectName: score.subject.name,
      testName: score.testName,
      obtained: score.marksObtained,
      total: score.totalMarks,
      percentage: Number(score.percentage.toFixed(2)),
      isAbsent: score.isAbsent
    }))

    return {
      studentId: student.id,
      rollNumber: student.rollNumber,
      name: student.name,
      section: student.section,
      classId: student.classId,
      className: student.class.name,
      subjects,
      tests,
      rawScores
    }
  }).sort((a, b) => {
    const aRoll = parseInt(a.rollNumber || '0') || 0
    const bRoll = parseInt(b.rollNumber || '0') || 0
    if (aRoll !== bRoll) return aRoll - bRoll
    return a.name.localeCompare(b.name)
  })
}

export async function fetchClassSubjects(classId: string) {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const role = session.user.role
  if (role === 'student' || role === 'admin') throw new Error('Forbidden: Access denied')

  const schoolId = role === 'school' ? session.user.id : session.user.schoolId
  if (!schoolId) throw new Error('Unauthorized')

  if (role === 'teacher' && !session.user.classIds?.includes(classId)) {
    throw new Error('Forbidden: You do not have access to this class')
  }

  // Find all subjects that have scores in this class
  const scores = await prisma.score.findMany({
    where: {
      student: { 
        classId,
        class: { schoolId }
      }
    },
    select: {
      subject: true
    },
    distinct: ['subjectId']
  })
  
  return scores.map(s => s.subject).sort((a, b) => a.name.localeCompare(b.name))
}

export async function fetchOverallMonthlyTop3(classId: string, monthStr: string) {
  if (!classId || typeof classId !== 'string' || classId.length > 100) {
    throw new Error('Invalid class ID')
  }

  const session = await auth()
  let schoolId: string | undefined

  if (session?.user) {
    const role = session.user.role
    if (role === 'admin') throw new Error('Forbidden: Access denied')

    if (role === 'school') {
      schoolId = session.user.id
    } else if (role === 'teacher' || role === 'student') {
      schoolId = session.user.schoolId
      if (!session.user.classIds?.includes(classId)) {
        throw new Error('Forbidden: You do not have access to this class')
      }
    }
  } else {
    // Public unauthenticated access for shared public leaderboard
    const classRecord = await prisma.class.findUnique({
      where: { id: classId },
      select: { id: true, schoolId: true }
    })
    if (!classRecord) throw new Error('Class not found')
    schoolId = classRecord.schoolId
  }

  if (!schoolId) throw new Error('School context not found')

  const scores = await prisma.score.findMany({
    where: {
      student: { 
        classId,
        class: { schoolId },
        showInLeaderboard: true
      }
    },
    include: {
      student: true
    }
  })
  
  const monthlyScores = scores.filter(s => {
    const d = new Date(s.testDate as any)
    const mStr = d.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    return mStr === monthStr
  })
  
  const studentMap = new Map<string, { name: string, obtained: number, total: number }>()
  
  for (const s of monthlyScores) {
    if (!studentMap.has(s.studentId)) {
      studentMap.set(s.studentId, { name: s.student.name, obtained: 0, total: 0 })
    }
    const stu = studentMap.get(s.studentId)!
    
    stu.total += s.totalMarks
    if (!s.isAbsent) {
      stu.obtained += s.marksObtained
    }
  }
  
  const results = Array.from(studentMap.values()).map(stu => ({
    name: stu.name,
    percentage: stu.total > 0 ? Number(((stu.obtained / stu.total) * 100).toFixed(2)) : 0
  }))
  
  results.sort((a, b) => {
    if (b.percentage !== a.percentage) return b.percentage - a.percentage
    return a.name.localeCompare(b.name)
  })
  
  const uniquePercentages = Array.from(new Set(results.map(r => r.percentage))).sort((a, b) => b - a)
  const top3Percentages = uniquePercentages.slice(0, 3)
  
  return results
    .filter(r => top3Percentages.includes(r.percentage))
    .map(r => ({
      ...r,
      rank: uniquePercentages.indexOf(r.percentage) + 1
    }))
}

export async function fetchSchoolBranding(classId: string) {
  const getCached = unstable_cache(
    async () => {
      const cls = await prisma.class.findUnique({
        where: { id: classId },
        select: {
          name: true,
          school: {
            select: {
              name: true,
              logoUrl: true,
              primaryColor: true,
              tagline: true,
            },
          },
        },
      })
      if (!cls) return null
      return {
        className: cls.name,
        school: {
          name: cls.school.name,
          logoUrl: cls.school.logoUrl,
          primaryColor: cls.school.primaryColor,
          tagline: cls.school.tagline,
        },
      }
    },
    [`school-branding:${classId}`],
    { revalidate: 300, tags: [`class:${classId}`] }
  )
  return getCached()
}

export async function sendReportSummariesToParents(params: {
  classId: string
  studentIds: string[]
  selectedTests: string[]
  selectedSubjects: string[]
}) {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const role = session.user.role
  if (role !== 'school' && role !== 'teacher') {
    throw new Error('Only school admins and teachers can send parent reports.')
  }

  const schoolId = role === 'school' ? session.user.id : session.user.schoolId
  if (!schoolId) throw new Error('School context missing.')

  const school = await prisma.school.findUnique({
    where: { id: schoolId },
    select: { name: true, senderName: true },
  })
  if (!school) throw new Error('School not found.')

  const senderName = await resolveMessageSenderName({
    schoolId,
    userId: session.user.id,
    role,
    userName: session.user.name,
    senderMode: 'personal',
  })

  const messageTemplates = await getSchoolMessageTemplates(schoolId)

  const scoresData = await fetchComprehensiveScores(
    params.classId,
    params.studentIds,
    params.selectedTests,
    params.selectedSubjects
  )

  const studentPhones = await prisma.student.findMany({
    where: { id: { in: params.studentIds }, classId: params.classId },
    select: { id: true, fatherPhone: true, fatherName: true, rollNumber: true },
  })
  const studentMetaMap = new Map(studentPhones.map(s => [s.id, s]))

  // Rank students by overall percentage for the selected tests/subjects
  const ranked = scoresData
    .map(s => {
      const totalObtained = s.subjects.reduce((sum, sub) => sum + sub.rawObtained, 0)
      const totalMarks = s.subjects.reduce((sum, sub) => sum + sub.rawTotal, 0)
      const pct = totalMarks > 0 ? Number(((totalObtained / totalMarks) * 100).toFixed(1)) : 0
      return { ...s, totalObtained, totalMarks, pct }
    })
    .sort((a, b) => b.pct - a.pct)

  const presentRanked = ranked.filter(s => s.totalMarks > 0 && !s.subjects.every(sub => sub.isAbsent))
  const classAvgPct =
    presentRanked.length > 0
      ? Number((presentRanked.reduce((sum, s) => sum + s.pct, 0) / presentRanked.length).toFixed(1))
      : null

  const testsLabel =
    params.selectedTests.length <= 4
      ? params.selectedTests.join(', ')
      : `${params.selectedTests.slice(0, 3).join(', ')} (+${params.selectedTests.length - 3} mazeed)`

  const accountId = role === 'teacher' ? session.user.id : schoolId
  let queued = 0
  let skippedNoPhone = 0

  for (let i = 0; i < ranked.length; i++) {
    const stu = ranked[i]
    const meta = studentMetaMap.get(stu.studentId)
    const phones = extractPhoneNumbers(meta?.fatherPhone)
    if (phones.length === 0) {
      skippedNoPhone++
      continue
    }

    const testCount = params.selectedTests.length
    const introLine = `Aap ke betay *${stu.name}* (${stu.className}) ke ${testCount} imtihanaat ki report:`

    const subjectLines = stu.subjects
      .map(sub => {
        const subPct = sub.rawTotal > 0 ? Math.round((sub.rawObtained / sub.rawTotal) * 100) : 0
        return sub.isAbsent
          ? `• ${sub.subjectName}: Ghair Hazir`
          : `• ${sub.subjectName}: ${sub.rawTotal} mein se ${sub.rawObtained} (${subPct}%)`
      })
      .join('\n')

    const presentSubs = stu.subjects.filter(sub => !sub.isAbsent && sub.rawTotal > 0)
    let bestWorstLines = ''
    if (presentSubs.length >= 2) {
      const sortedSubs = [...presentSubs].sort(
        (a, b) => b.rawObtained / b.rawTotal - a.rawObtained / a.rawTotal
      )
      const best = sortedSubs[0]
      const weakest = sortedSubs[sortedSubs.length - 1]
      if (best.subjectName !== weakest.subjectName) {
        bestWorstLines =
          `\n• *Sab se Behtar Mazmoon:* ${best.subjectName}` +
          `\n• *Sab se Kamzor Mazmoon:* ${weakest.subjectName}`
      }
    }

    const weakSubs = presentSubs.filter(sub => (sub.rawObtained / sub.rawTotal) * 100 < 55).map(s => s.subjectName)

    const validTests = stu.tests.filter(t => !t.isAbsent && t.rawTotal > 0)
    let progressLine = ''
    if (validTests.length >= 2) {
      const firstT = validTests[0]
      const lastT = validTests[validTests.length - 1]
      const diff = Number((lastT.percentage - firstT.percentage).toFixed(1))
      const firstPct = Math.round(firstT.percentage)
      const lastPct = Math.round(lastT.percentage)
      if (diff > 0) {
        progressLine = `\n• *Rujhan:* Pehle se +${diff}% behtar hua hai (${firstPct}% se ${lastPct}%)`
      } else if (diff < 0) {
        progressLine = `\n• *Rujhan:* Pehle se ${Math.abs(diff)}% kam hua hai (${firstPct}% se ${lastPct}%)`
      } else {
        progressLine = `\n• *Rujhan:* Karkardagi ek jaisi rahi (${lastPct}%)`
      }
    }

    const allAbsent = stu.subjects.length > 0 && stu.subjects.every(sub => sub.isAbsent)
    const missedTestsCount = stu.tests.filter(t => t.isAbsent).length
    const missedTestsLine = `\n• *Chhore Gaye Imtihanaat (absent):* ${testCount} mein se ${missedTestsCount}`
    const positionLine = allAbsent
      ? ''
      : `\n• *Position:* ${ranked.length} bachon mein se #${i + 1}`

    let advice = ''
    if (allAbsent) {
      advice = 'Bacha in imtihanaat mein ghair hazir raha. Ghar se baqaidgi yaqeeni banayein aur zaroorat ho to mujh se baat karein.'
    } else if (stu.pct < 35) {
      advice = 'Nateeja bohat kamzor hai. Mazeed mehnat ki zaroorat hai taa-ke final papers mein ache number hasil kar sake.'
    } else if (presentSubs.length > 0 && weakSubs.length === presentSubs.length) {
      advice = 'Nateeja kamzor hai. Mazeed mehnat ki zaroorat hai taa-ke final papers mein ache number hasil kar sake. Ghar mein rozana dohrai aur mashq karwayein.'
    } else if (weakSubs.length > 0) {
      advice = `${weakSubs.join(', ')} par ghar mein thori mazeed tawajjo dein aur rozana dohrai karwayein, baqi mazameen mein karkardagi achi hai.`
    } else if (stu.pct >= 75) {
      advice = 'MaShaAllah bohat achi mehnat kar raha hai, isi tarah lagan ke saath parhai jari rakhwayein.'
    } else {
      advice = 'Karkardagi theek hai, rozana thori mazeed mashq se number aur bhi ache ho sakte hain.'
    }

    if (!allAbsent && missedTestsCount > 0) {
      advice += ` Aur ${missedTestsCount} imtihanat mey ghair hazir raha hai, koshish karein ke aainda koi imtihan na chhote.`
    }

    let msg =
      `Assalam-o-Alaikum,\n` +
      `${introLine}\n\n` +
      `• *Kul Number:* ${stu.totalMarks} mein se ${stu.totalObtained} (*${stu.pct}%*)` +
      positionLine +
      missedTestsLine +
      progressLine +
      (subjectLines ? `\n\n*Har Mazmoon ke Number:*\n${subjectLines}` : '') +
      bestWorstLines +
      `\n\n*Mashwara:* ${advice}`

    const footerText = formatMessageTemplate(messageTemplates.MESSAGE_FOOTER, { schoolName: senderName })
    if (footerText && footerText.trim() && !msg.trimEnd().endsWith(footerText.trim())) {
      msg += `\n\n${footerText.trim()}`
    }
    for (const phone of phones) {
      await prisma.whatsAppQueue.create({
        data: {
          studentId: stu.studentId,
          phone,
          message: msg,
          status: 'PENDING',
          accountId,
        },
      })
      queued++
    }
  }

  await logAudit({
    schoolId,
    actorId: session.user.id,
    actorName: session.user.name || session.user.username || 'Staff',
    actorRole: role,
    action: 'WHATSAPP_QUEUE',
    entityType: 'WhatsAppQueue',
    entityId: params.classId,
    summary: `Queued ${queued} parent performance report summaries (${ranked.length} students)`,
    metadata: { classId: params.classId, queued, skippedNoPhone },
  })

  return { success: true, queued, skippedNoPhone, studentCount: ranked.length }
}
