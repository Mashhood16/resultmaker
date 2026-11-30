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
  { value: 'monday', label: 'Monday (پیر)', romanUrdu: 'Peer (Monday) ko', urdu: 'پیر (Monday) کو' },
  { value: 'tuesday', label: 'Tuesday (منگل)', romanUrdu: 'Mangal (Tuesday) ko', urdu: 'منگل (Tuesday) کو' },
  { value: 'wednesday', label: 'Wednesday (بدھ)', romanUrdu: 'Budh (Wednesday) ko', urdu: 'بدھ (Wednesday) کو' },
  { value: 'thursday', label: 'Thursday (جمعرات)', romanUrdu: 'Jumerat (Thursday) ko', urdu: 'جمعرات (Thursday) کو' },
  { value: 'friday', label: 'Friday (جمعہ)', romanUrdu: 'Jummah (Friday) ko', urdu: 'جمعہ (Friday) کو' },
  { value: 'saturday', label: 'Saturday (ہفتہ)', romanUrdu: 'Hafta (Saturday) ko', urdu: 'ہفتہ (Saturday) کو' },
  { value: 'sunday', label: 'Sunday (اتوار)', romanUrdu: 'Itwar (Sunday) ko', urdu: 'اتوار (Sunday) کو' }
]

export interface RemedialClause {
  roman: string
  urdu: string
}

/**
 * Builds clean, natural sentence clauses for test revision without robotic headings.
 * STRICT RULE: Absolutely NO use of words "punishment", "saza", or "سزا".
 */
export function buildTestRemedialClause(config: RemedialTaskConfig, marksObtained: number): RemedialClause | null {
  if (!config.enabled) return null
  if (marksObtained >= config.thresholdMarks) return null

  const scopeRoman = config.syllabusScope === 'full' 
    ? 'Full Syllabus' 
    : config.syllabusScope === 'half' 
    ? 'Half Syllabus' 
    : (config.customChapters?.trim() ? `"${config.customChapters.trim()}"` : 'Test Syllabus')

  const scopeUrdu = config.syllabusScope === 'full' 
    ? 'مکمل سلیبس' 
    : config.syllabusScope === 'half' 
    ? 'نصف سلیبس' 
    : (config.customChapters?.trim() ? `"${config.customChapters.trim()}"` : 'ٹیسٹ سلیبس')

  const repNum = config.repetitions || '1'
  const repRoman = `${repNum} martaba (${repNum} time${repNum === '1' ? '' : 's'})`
  const repUrdu = `${repNum} بار (${repNum} times)`

  const selectedDay = CHECK_DAY_OPTIONS.find(d => d.value === (config.checkDay || 'tomorrow')) || CHECK_DAY_OPTIONS[0]
  const isTomorrow = !config.checkDay || config.checkDay === 'tomorrow'
  const romanDayText = isTomorrow 
    ? 'kal jama karwaye (ye kaam kal check ho ga)' 
    : `${selectedDay.romanUrdu} jama karwaye (ye kaam ${selectedDay.romanUrdu} check ho ga)`
  const urduDayText = isTomorrow 
    ? 'کل جمع کروائے (یہ کام کل چیک ہو گا)' 
    : `${selectedDay.urdu} جمع کروائے (یہ کام ${selectedDay.urdu} چیک ہو گا)`

  let roman = `Bacha behtari ke liye ${scopeRoman} ko ${repRoman} likh kar ${romanDayText}.`
  let urdu = `بچہ بہتری کے لیے ${scopeUrdu} کو ${repUrdu} لکھ کر ${urduDayText}۔`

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
