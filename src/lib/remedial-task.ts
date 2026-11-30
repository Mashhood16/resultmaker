export interface RemedialTaskConfig {
  enabled: boolean
  thresholdMarks: number
  syllabusScope: 'full' | 'half' | 'custom'
  customChapters?: string
  repetitions: '1' | '2' | '3' | '4' | '5'
  checkDay?: string
  callParents?: boolean
}

export interface CheckDayOption {
  value: string
  label: string
  romanUrdu: string
  urdu: string
}

export const CHECK_DAY_OPTIONS: CheckDayOption[] = [
  { value: 'tomorrow', label: 'Tomorrow / Next Day (کل)', romanUrdu: 'kal', urdu: 'کل' },
  { value: 'monday', label: 'Monday (پیر)', romanUrdu: 'Peer ko', urdu: 'پیر کو' },
  { value: 'tuesday', label: 'Tuesday (منگل)', romanUrdu: 'Mangal ko', urdu: 'منگل کو' },
  { value: 'wednesday', label: 'Wednesday (بدھ)', romanUrdu: 'Budh ko', urdu: 'بدھ کو' },
  { value: 'thursday', label: 'Thursday (جمعرات)', romanUrdu: 'Jumerat ko', urdu: 'جمعرات کو' },
  { value: 'friday', label: 'Friday (جمعہ)', romanUrdu: 'Jummah ko', urdu: 'جمعہ کو' },
  { value: 'saturday', label: 'Saturday (ہفتہ)', romanUrdu: 'Hafta ko', urdu: 'ہفتہ کو' },
  { value: 'sunday', label: 'Sunday (اتوار)', romanUrdu: 'Itwar ko', urdu: 'اتوار کو' }
]

export interface RemedialClause {
  roman: string
  urdu: string
}

/**
 * Builds clean, natural sentence clauses for test revision without robotic headings or awkward repetitions.
 * STRICT RULE: Absolutely NO use of words "punishment", "saza", or "سزا".
 */
export function buildTestRemedialClause(config: RemedialTaskConfig, marksObtained: number): RemedialClause | null {
  if (!config.enabled) return null
  if (marksObtained >= config.thresholdMarks) return null

  const repNum = config.repetitions || '1'
  const repRoman = `${repNum} baar`
  const repUrdu = `${repNum} بار`

  const selectedDay = CHECK_DAY_OPTIONS.find(d => d.value === (config.checkDay || 'tomorrow')) || CHECK_DAY_OPTIONS[0]
  const isTomorrow = !config.checkDay || config.checkDay === 'tomorrow'
  const romanDayText = isTomorrow ? 'kal check karwaye' : `${selectedDay.romanUrdu} check karwaye`
  const urduDayText = isTomorrow ? 'کل چیک کروائے' : `${selectedDay.urdu} چیک کروائے`

  let roman: string
  let urdu: string

  if (config.syllabusScope === 'full') {
    roman = `Bacha full syllabus ${repRoman} likh kar ${romanDayText}.`
    urdu = `بچہ مکمل سلیبس ${repUrdu} لکھ کر ${urduDayText}۔`
  } else if (config.syllabusScope === 'half') {
    roman = `Bacha half syllabus ${repRoman} likh kar ${romanDayText}.`
    urdu = `بچہ نصف سلیبس ${repUrdu} لکھ کر ${urduDayText}۔`
  } else {
    const customText = config.customChapters?.trim() || 'test syllabus'
    roman = `Bacha ${customText} ko ${repRoman} likh kar ${romanDayText}.`
    urdu = `بچہ ${customText} کو ${repUrdu} لکھ کر ${urduDayText}۔`
  }

  if (config.callParents) {
    roman += ` Waldein kal school timing mein mulaqat ke liye school tashreef layein.`
    urdu += ` والدین کل سکول اوقات میں ملاقات کے لیے سکول تشریف لائیں۔`
  }

  return { roman, urdu }
}

/**
 * Builds the respectful, educational remedial / revision message clause.
 * STRICT RULE: Absolutely NO use of words "punishment", "saza", or "سزا".
 * Incorporates the selected day of the week when the work will be checked.
 * STRICT PARENT CALL RULE: Only includes parent meeting request when callParents is explicitly TRUE.
 */
export function buildTestRemedialMessage(config: RemedialTaskConfig, marksObtained: number): string | null {
  const clause = buildTestRemedialClause(config, marksObtained)
  if (!clause) return null
  return `\n\n${clause.roman}\n\n${clause.urdu}`
}

/**
 * Seamlessly integrates the remedial clause into the test low message without robotic headings.
 * Inserts the Roman clause right before the closing "Barae meharbani" line,
 * and the Urdu clause right before the closing "براہ مہربانی" line.
 */
export function insertRemedialIntoTestMessage(
  baseMessage: string,
  clause: RemedialClause
): string {
  if (!baseMessage) return `${clause.roman}\n\n${clause.urdu}`

  // Standard two-paragraph structure: Part 0 is Roman Urdu, Part 1 is Urdu
  const parts = baseMessage.split('\n\n')
  if (parts.length >= 2) {
    let romanPart = parts[0]
    if (romanPart.includes('Barae meharbani')) {
      romanPart = romanPart.replace('Barae meharbani', `${clause.roman} Barae meharbani`)
    } else {
      romanPart = `${romanPart} ${clause.roman}`
    }

    let urduPart = parts[1]
    if (urduPart.includes('براہ مہربانی')) {
      urduPart = urduPart.replace('براہ مہربانی', `${clause.urdu} براہ مہربانی`)
    } else {
      urduPart = `${urduPart} ${clause.urdu}`
    }

    parts[0] = romanPart
    parts[1] = urduPart
    return parts.join('\n\n')
  }

  // Fallback
  if (baseMessage.includes('Barae meharbani')) {
    return baseMessage.replace('Barae meharbani', `${clause.roman}\n\n${clause.urdu}\n\nBarae meharbani`)
  }

  return `${baseMessage}\n\n${clause.roman}\n\n${clause.urdu}`
}
