export interface RemedialTaskConfig {
  enabled: boolean
  thresholdMarks: number
  syllabusScope: 'full' | 'half' | 'custom'
  customChapters?: string
  repetitions: '1' | '2' | '3' | '4' | '5'
  checkDay?: string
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

/**
 * Builds the respectful, educational remedial / revision message clause.
 * STRICT RULE: Absolutely NO use of words "punishment", "saza", or "سزا".
 * Incorporates the selected day of the week when the work will be checked.
 */
export function buildTestRemedialMessage(config: RemedialTaskConfig, marksObtained: number): string | null {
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
  const dayRoman = selectedDay.romanUrdu
  const dayUrdu = selectedDay.urdu

  const romanText = `📌 Zaroori Hidayat (Revision Task):\nBache ki parhai aur test mein behtari ke liye hidayat di jaati hai ke bacha ${scopeRoman} ko ${repRoman} likh kar ${dayRoman} school aate hi check karwaye.`
  const urduText = `📌 ضروری ہدایت (دہرائی اور اصلاحی ٹاسک):\nبچے کی پڑھائی اور امتحان میں بہتری کے لیے ہدایت دی جاتی ہے کہ بچہ ${scopeUrdu} کو ${repUrdu} لکھ کر ${dayUrdu} سکول آتے ہی لازمی چیک کروائے۔`

  return `\n\n${romanText}\n\n${urduText}`
}
