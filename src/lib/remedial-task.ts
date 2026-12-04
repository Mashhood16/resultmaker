export interface RemedialTaskConfig {
  enabled: boolean
  thresholdMarks: number
  groupAThreshold?: number
  groupBThreshold?: number
  groupCThreshold?: number
  syllabusScope?: 'full' | 'half' | 'custom'
  customChapters?: string
  chapters?: string
  repetitions: '1' | '2' | '3' | '4' | '5'
  checkDay?: string
  callParents?: boolean
}

export function getEffectiveRemedialThreshold(config: RemedialTaskConfig, studyGroup?: string | null): number {
  const g = studyGroup?.trim().toUpperCase()
  if (g === 'A' && typeof config.groupAThreshold === 'number' && !isNaN(config.groupAThreshold)) {
    return config.groupAThreshold
  }
  if (g === 'B' && typeof config.groupBThreshold === 'number' && !isNaN(config.groupBThreshold)) {
    return config.groupBThreshold
  }
  if (g === 'C' && typeof config.groupCThreshold === 'number' && !isNaN(config.groupCThreshold)) {
    return config.groupCThreshold
  }
  return config.thresholdMarks
}

export interface CheckDayOption {
  value: string
  label: string
  romanUrdu: string
  urdu: string
}

export const CHECK_DAY_OPTIONS: CheckDayOption[] = [
  { value: 'tomorrow', label: 'Tomorrow / Next Day (کل)', romanUrdu: 'kal', urdu: 'کل' },
  { value: 'monday', label: 'Monday (پیر)', romanUrdu: 'Monday ko', urdu: 'پیر کو' },
  { value: 'tuesday', label: 'Tuesday (منگل)', romanUrdu: 'Tuesday ko', urdu: 'منگل کو' },
  { value: 'wednesday', label: 'Wednesday (بدھ)', romanUrdu: 'Wednesday ko', urdu: 'بدھ کو' },
  { value: 'thursday', label: 'Thursday (جمعرات)', romanUrdu: 'Thursday ko', urdu: 'جمعرات کو' },
  { value: 'friday', label: 'Friday (جمعہ)', romanUrdu: 'Friday ko', urdu: 'جمعہ کو' },
  { value: 'saturday', label: 'Saturday (ہفتہ)', romanUrdu: 'Saturday ko', urdu: 'ہفتہ کو' },
  { value: 'sunday', label: 'Sunday (اتوار)', romanUrdu: 'Sunday ko', urdu: 'اتوار کو' }
]

export interface RemedialClause {
  roman: string
  urdu: string
}

/**
 * Builds clean, natural sentence clauses for test revision without robotic headings or awkward repetitions.
 * STRICT RULE: Absolutely NO use of words "punishment", "saza", or "سزا".
 */
export function buildTestRemedialClause(
  config: RemedialTaskConfig,
  marksObtained: number,
  isAbsent: boolean = false,
  studyGroup?: string | null
): RemedialClause | null {
  if (!config.enabled) return null
  const effectiveThreshold = getEffectiveRemedialThreshold(config, studyGroup)
  if (!isAbsent && marksObtained >= effectiveThreshold) return null

  const repNum = config.repetitions || '1'
  const repRoman = `${repNum} baar`
  const repUrdu = `${repNum} بار`

  const selectedDay = CHECK_DAY_OPTIONS.find(d => d.value === (config.checkDay || 'tomorrow')) || CHECK_DAY_OPTIONS[0]
  const isTomorrow = !config.checkDay || config.checkDay === 'tomorrow'
  const romanDayText = isTomorrow ? 'kal' : selectedDay.romanUrdu
  const urduDayText = isTomorrow ? 'کل' : selectedDay.urdu

  const rawChapters = (config.customChapters || config.chapters || '').trim()
  let chapterText = rawChapters
  if (rawChapters) {
    if (!/^(chapter|unit|ch\.?|sabaq)/i.test(rawChapters)) {
      chapterText = `Chapter ${rawChapters}`
    }
  } else {
    chapterText = 'test ke chapters'
  }

  const scopeRoman = `${chapterText} ko`
  const scopeUrdu = `${chapterText} کو`

  const reasonRoman = isAbsent ? 'Test mein ghair hazir hone ki wajah se' : 'Kam number lene ki wajah se'
  const reasonUrdu = isAbsent ? 'ٹیسٹ میں غیر حاضر ہونے کی وجہ سے' : 'کم نمبر لینے کی وجہ سے'

  let roman = `${reasonRoman} bache ko ${scopeRoman} ${repRoman} likhne ka kaam diya gaya hai jo ${romanDayText} check ho ga. Umeed hai bacha tab tak apna kaam mukammal kar ke laye ga.`
  let urdu = `${reasonUrdu} بچے کو ${scopeUrdu} ${repUrdu} لکھنے کا کام دیا گیا ہے جو ${urduDayText} چیک ہو گا۔ امید ہے بچہ تب تک اپنا کام مکمل کر کے لائے گا۔`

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
export function buildTestRemedialMessage(config: RemedialTaskConfig, marksObtained: number, isAbsent: boolean = false): string | null {
  const clause = buildTestRemedialClause(config, marksObtained, isAbsent)
  if (!clause) return null
  return `\n\n${clause.roman}\n\n${clause.urdu}`
}

/**
 * Inserts the remedial clause into the test low message as dedicated paragraphs.
 * Paragraph 1: Roman marks report + "Barae meharbani bache ki parhai par tawajah dein."
 * Paragraph 2: Roman remedial task ("Kam number lene ki wajah se bache ko...")
 * Paragraph 3: Urdu marks report + "براہ مہربانی بچے کی پڑھائی پر توجہ دیں۔"
 * Paragraph 4: Urdu remedial task ("کم نمبر لینے کی وجہ سے بچے کو...")
 */
export function insertRemedialIntoTestMessage(
  baseMessage: string,
  clause: RemedialClause
): string {
  if (!baseMessage) return `${clause.roman}\n\n${clause.urdu}`

  // Standard two-paragraph structure: Part 0 is Roman Urdu report, Part 1 is Urdu report
  const parts = baseMessage.split('\n\n')
  if (parts.length >= 2) {
    const romanReport = parts[0].trim()
    const urduReport = parts[1].trim()
    return `${romanReport}\n\n${clause.roman}\n\n${urduReport}\n\n${clause.urdu}`
  }

  return `${baseMessage}\n\n${clause.roman}\n\n${clause.urdu}`
}
