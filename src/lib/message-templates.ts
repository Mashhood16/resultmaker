import prisma from '@/lib/prisma'

export type TemplateType =
  | 'TEST_ABSENT'
  | 'TEST_HIGH'
  | 'TEST_AVERAGE'
  | 'TEST_LOW'
  | 'COPY_COMPLETE'
  | 'COPY_INCOMPLETE'
  | 'COPY_ABSENT'
  | 'COPY_NOT_BROUGHT'
  | 'MESSAGE_FOOTER'

export interface TemplateDefinition {
  type: TemplateType
  title: string
  category: 'Test Results' | 'Copy Checking' | 'General'
  description: string
  variables: { key: string; label: string; sample: string }[]
  defaultContent: string
}

export const TEMPLATE_DEFINITIONS: Record<TemplateType, TemplateDefinition> = {
  TEST_ABSENT: {
    type: 'TEST_ABSENT',
    title: 'Test Absent',
    category: 'Test Results',
    description: 'Sent when a student is absent from a scheduled test.',
    variables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'subjectName', label: 'Subject', sample: 'Physics' },
      { key: 'subjectUrduName', label: 'Urdu Subject', sample: 'طبیعیات' },
      { key: 'testDate', label: 'Test Date (English)', sample: '15 Nov 2026' },
      { key: 'urduDate', label: 'Test Date (Urdu/Numeric)', sample: '15-11-2026' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultContent: `Assalam o Alaikum. Aap ka bacha {studentName} (Class {className}) {testDate} ko hone wale {subjectName} ke test mein ghair hazir (absent) tha. Barae meharbani is baat ka khayal rakhein ke bacha regular test de.\n\nالسلام علیکم! آپ کا بچہ {studentUrduName} تاریخ {urduDate} کو ہونے والے {subjectUrduName} کے امتحان میں غیر حاضر تھا۔ براہ مہربانی اس بات کا خیال رکھیں کہ بچہ باقاعدگی سے امتحان دے۔`
  },

  TEST_HIGH: {
    type: 'TEST_HIGH',
    title: 'Test High Score (≥ 70%)',
    category: 'Test Results',
    description: 'Sent when a student scores 70% or higher.',
    variables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'subjectName', label: 'Subject', sample: 'Mathematics' },
      { key: 'subjectUrduName', label: 'Urdu Subject', sample: 'ریاضی' },
      { key: 'testDate', label: 'Test Date (English)', sample: '15 Nov 2026' },
      { key: 'urduDate', label: 'Test Date (Urdu/Numeric)', sample: '15-11-2026' },
      { key: 'marksObtained', label: 'Marks Obtained', sample: '45' },
      { key: 'totalMarks', label: 'Total Marks', sample: '50' },
      { key: 'percentage', label: 'Percentage', sample: '90' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultContent: `Assalam o Alaikum! Aap ke bache {studentName} (Class {className}) ne {testDate} ko hone wale {subjectName} ke test mein bohot achi karkardagi dikhai hai. Us ne {totalMarks} mein se {marksObtained} marks haasil kiye hain. Shabash!\n\nالسلام علیکم! آپ کے بچے {studentUrduName} نے تاریخ {urduDate} کو ہونے والے {subjectUrduName} کے امتحان میں بہت اچھی کارکردگی دکھائی ہے۔ اس نے {totalMarks} میں سے {marksObtained} نمبر حاصل کیے ہیں۔ شاباش!`
  },

  TEST_AVERAGE: {
    type: 'TEST_AVERAGE',
    title: 'Test Average Score (40% - 69%)',
    category: 'Test Results',
    description: 'Sent when a student scores between 40% and 69%.',
    variables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'subjectName', label: 'Subject', sample: 'English' },
      { key: 'subjectUrduName', label: 'Urdu Subject', sample: 'انگریزی' },
      { key: 'testDate', label: 'Test Date (English)', sample: '15 Nov 2026' },
      { key: 'urduDate', label: 'Test Date (Urdu/Numeric)', sample: '15-11-2026' },
      { key: 'marksObtained', label: 'Marks Obtained', sample: '28' },
      { key: 'totalMarks', label: 'Total Marks', sample: '50' },
      { key: 'percentage', label: 'Percentage', sample: '56' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultContent: `Assalam o Alaikum. Aap ke bache {studentName} (Class {className}) ki {testDate} ko hone wale {subjectName} ke test mein karkardagi munasib (average) rahi aur us ne {totalMarks} mein se {marksObtained} marks haasil kiye hain. Hum umeed karte hain ke aainda tests mein karkardagi mazeed behtar hogi.\n\nالسلام علیکم! آپ کے بچے {studentUrduName} کی تاریخ {urduDate} کو ہونے والے {subjectUrduName} کے امتحان میں کارکردگی مناسب رہی اور اس نے {totalMarks} میں سے {marksObtained} نمبر حاصل کیے ہیں۔ ہم امید کرتے ہیں کہ آئندہ امتحانات میں کارکردگی مزید بہتر ہوگی۔`
  },

  TEST_LOW: {
    type: 'TEST_LOW',
    title: 'Test Low Score (< 40%)',
    category: 'Test Results',
    description: 'Sent when a student scores less than 40%.',
    variables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'subjectName', label: 'Subject', sample: 'Science' },
      { key: 'subjectUrduName', label: 'Urdu Subject', sample: 'سائنس' },
      { key: 'testDate', label: 'Test Date (English)', sample: '15 Nov 2026' },
      { key: 'urduDate', label: 'Test Date (Urdu/Numeric)', sample: '15-11-2026' },
      { key: 'marksObtained', label: 'Marks Obtained', sample: '14' },
      { key: 'totalMarks', label: 'Total Marks', sample: '50' },
      { key: 'percentage', label: 'Percentage', sample: '28' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultContent: `Assalam o Alaikum. Aap ke bache {studentName} (Class {className}) ne {testDate} ko hone wale {subjectName} ke test mein {totalMarks} mein se sirf {marksObtained} marks haasil kiye hain. Barae meharbani bache ki parhai par tawajah dein.\n\nالسلام علیکم! آپ کے بچے {studentUrduName} نے تاریخ {urduDate} کو ہونے والے {subjectUrduName} کے امتحان میں {totalMarks} میں سے صرف {marksObtained} نمبر حاصل کیے ہیں۔ براہ مہربانی بچے کی پڑھائی پر توجہ دیں۔`
  },

  COPY_COMPLETE: {
    type: 'COPY_COMPLETE',
    title: 'Copy Checking - Complete',
    category: 'Copy Checking',
    description: 'Sent when notebook/copy is complete and verified.',
    variables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'subjectName', label: 'Subject', sample: 'Urdu' },
      { key: 'subjectUrduName', label: 'Urdu Subject', sample: 'اردو' },
      { key: 'checkDate', label: 'Check Date', sample: '15 Nov 2026' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultContent: `Assalam o Alaikum! Aap ke bache {studentName} (Class {className}) ki {subjectName} ki copy mukammal (complete) hai aur check kar li gayi hai. Shabash!\n\nالسلام علیکم! آپ کے بچے {studentUrduName} کی {subjectUrduName} کی کاپی مکمل ہے اور چیک کر لی گئی ہے۔ شاباش!`
  },

  COPY_INCOMPLETE: {
    type: 'COPY_INCOMPLETE',
    title: 'Copy Checking - Incomplete',
    category: 'Copy Checking',
    description: 'Sent when notebook/copy is incomplete, with missing chapters.',
    variables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'subjectName', label: 'Subject', sample: 'English' },
      { key: 'subjectUrduName', label: 'Urdu Subject', sample: 'انگریزی' },
      { key: 'missingChapters', label: 'Missing Chapters Text', sample: 'Ch 2, 4' },
      { key: 'missingCount', label: 'Number of Missing Chapters', sample: '2' },
      { key: 'chapterWord', label: 'Chapter/Chapters (Roman)', sample: 'chapters' },
      { key: 'chapterWordUrdu', label: 'Chapter/Chapters (Urdu)', sample: 'اسباق' },
      { key: 'checkDate', label: 'Check Date', sample: '15 Nov 2026' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultContent: `Assalam o Alaikum! Aap ke bache {studentName} (Class {className}) ki {subjectName} ki copy namukammal (incomplete) hai. Is mein {missingCount} {chapterWord} ({missingChapters}) ka kaam baqi hai. Barae meharbani is par tawajah dein aur bache ka kaam mukammal karwayen.\n\nالسلام علیکم! آپ کے بچے {studentUrduName} کی {subjectUrduName} کی کاپی نامکمل ہے۔ اس میں {missingCount} {chapterWordUrdu} ({missingChapters}) کا کام باقی ہے۔ براہ مہربانی اس پر توجہ دیں اور بچے کا کام مکمل کروائیں۔`
  },

  COPY_ABSENT: {
    type: 'COPY_ABSENT',
    title: 'Copy Checking - Student Absent',
    category: 'Copy Checking',
    description: 'Sent when student is absent on copy checking day.',
    variables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'subjectName', label: 'Subject', sample: 'Mathematics' },
      { key: 'subjectUrduName', label: 'Urdu Subject', sample: 'ریاضی' },
      { key: 'checkDate', label: 'Check Date', sample: '15 Nov 2026' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultContent: `Assalam o Alaikum! Aap ka bacha {studentName} (Class {className}) aaj gair hazir (absent) tha jis ki wajah se {subjectName} ki copy check nahi ho saki.\n\nالسلام علیکم! آپ کا بچہ {studentUrduName} آج غیر حاضر تھا جس کی وجہ سے {subjectUrduName} کی کاپی چیک نہیں ہو سکی۔`
  },

  COPY_NOT_BROUGHT: {
    type: 'COPY_NOT_BROUGHT',
    title: 'Copy Checking - Not Brought',
    category: 'Copy Checking',
    description: 'Sent when student forgot or did not bring their copy to school.',
    variables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'subjectName', label: 'Subject', sample: 'Islamiyat' },
      { key: 'subjectUrduName', label: 'Urdu Subject', sample: 'اسلامیات' },
      { key: 'checkDate', label: 'Check Date', sample: '15 Nov 2026' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultContent: `Assalam o Alaikum! Aap ka bacha {studentName} (Class {className}) aaj {subjectName} ki copy school nahi laya jis ki wajah se checking nahi ho saki. Barae meharbani koshish karein jab copies check ka kaha jaye bache ke paas mojood ho.\n\nالسلام علیکم! آپ کا بچہ {studentUrduName} آج {subjectUrduName} کی کاپی سکول نہیں لایا جس کی وجہ سے چیکنگ نہیں ہو سکی۔ براہ مہربانی کوشش کریں جب کاپیاں چیک کرنے کا کہا جائے بچے کے پاس موجود ہو۔`
  },

  MESSAGE_FOOTER: {
    type: 'MESSAGE_FOOTER',
    title: 'Message Sign-off / Footer',
    category: 'General',
    description: 'Appended at the bottom of all dispatched WhatsApp messages.',
    variables: [
      { key: 'schoolName', label: 'Sender / School Name', sample: 'The Knowledge Academy' }
    ],
    defaultContent: `{schoolName}`
  }
}

/**
 * Replaces placeholders like {studentName} in template with provided variable values.
 * Automatically prevents duplicate "Class Class 7" if className already has "Class ".
 */
export function formatMessageTemplate(
  templateContent: string,
  variables: Record<string, string | number | null | undefined>
): string {
  const vars = { ...variables }
  if (vars.className) {
    const rawClass = String(vars.className).trim()
    if (/class\s+\{className\}/i.test(templateContent)) {
      vars.className = rawClass.replace(/^(class|grade)\s+/i, '')
    }
  }

  return templateContent.replace(/\{(\w+)\}/g, (match, key) => {
    const val = vars[key]
    if (val !== undefined && val !== null) {
      return String(val)
    }
    return match
  })
}

/**
 * Retrieves custom templates for a school, falling back to defaults for any uncustomized types.
 */
export async function getSchoolMessageTemplates(
  schoolId: string
): Promise<Record<TemplateType, string>> {
  const result: Record<TemplateType, string> = {
    TEST_ABSENT: TEMPLATE_DEFINITIONS.TEST_ABSENT.defaultContent,
    TEST_HIGH: TEMPLATE_DEFINITIONS.TEST_HIGH.defaultContent,
    TEST_AVERAGE: TEMPLATE_DEFINITIONS.TEST_AVERAGE.defaultContent,
    TEST_LOW: TEMPLATE_DEFINITIONS.TEST_LOW.defaultContent,
    COPY_COMPLETE: TEMPLATE_DEFINITIONS.COPY_COMPLETE.defaultContent,
    COPY_INCOMPLETE: TEMPLATE_DEFINITIONS.COPY_INCOMPLETE.defaultContent,
    COPY_ABSENT: TEMPLATE_DEFINITIONS.COPY_ABSENT.defaultContent,
    COPY_NOT_BROUGHT: TEMPLATE_DEFINITIONS.COPY_NOT_BROUGHT.defaultContent,
    MESSAGE_FOOTER: TEMPLATE_DEFINITIONS.MESSAGE_FOOTER.defaultContent
  }

  if (!schoolId) return result

  try {
    const customTemplates = await prisma.messageTemplate.findMany({
      where: { schoolId }
    })

    for (const ct of customTemplates) {
      const type = ct.type as TemplateType
      if (type in result && ct.content && ct.content.trim()) {
        result[type] = ct.content
      }
    }
  } catch (error) {
    console.error('Error fetching custom message templates:', error)
  }

  return result
}

/**
 * Resolves the WhatsApp message sender sign-off for a school from school.senderName,
 * falling back to school.name if senderName is not configured.
 */
export async function getSchoolSenderName(schoolId: string): Promise<string> {
  if (!schoolId) return 'School Administration'
  try {
    const school = await prisma.school.findUnique({
      where: { id: schoolId },
      select: { senderName: true, name: true },
    })
    return school?.senderName?.trim() || school?.name || 'School Administration'
  } catch (error) {
    console.error('Error fetching school senderName:', error)
    return 'School Administration'
  }
}

/**
 * Resolves the WhatsApp footer name based on the logged-in user:
 * - Teachers always sign off with their own name (`userName`).
 * - School admins can choose between `'personal'` (`school.senderName`) and `'school'` (`school.name`).
 */
export async function resolveMessageSenderName(params: {
  schoolId: string
  userId?: string | null
  role?: string | null
  userName?: string | null
  senderMode?: string | null
}): Promise<string> {
  const { schoolId, userId, role, userName, senderMode = 'personal' } = params
  if (role === 'teacher') {
    if (userId) {
      try {
        const user = await prisma.user.findUnique({
          where: { id: userId },
          select: { name: true },
        })
        if (user?.name?.trim()) return user.name.trim()
      } catch (error) {
        console.error('Error fetching teacher name:', error)
      }
    }
    if (userName?.trim()) return userName.trim()
  }
  if (!schoolId) return userName?.trim() || 'School Administration'
  try {
    const school = await prisma.school.findUnique({
      where: { id: schoolId },
      select: { senderName: true, name: true },
    })
    if (senderMode === 'school') {
      return school?.name?.trim() || school?.senderName?.trim() || 'School Administration'
    }
    return school?.senderName?.trim() || school?.name?.trim() || userName?.trim() || 'School Administration'
  } catch (error) {
    console.error('Error resolving message senderName:', error)
    return userName?.trim() || 'School Administration'
  }
}
