export interface RemedialTaskConfig {
  enabled: boolean
  thresholdMarks: number
  syllabusScope: 'full' | 'half' | 'custom'
  customChapters?: string
  repetitions: '1' | '2' | '3' | '4' | '5'
}

/**
 * Builds the respectful, educational remedial / revision message clause.
 * STRICT RULE: Absolutely NO use of words "punishment", "saza", or "سزا".
 * ONLY contains the syllabus writing task and repetition (no meeting requests).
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

  const romanText = `📌 Zaroori Hidayat (Revision Task):\nBache ki parhai aur test mein behtari ke liye hidayat di jaati hai ke bacha ${scopeRoman} ko ${repRoman} likh kar kal school aate hi check karwaye.`
  const urduText = `📌 ضروری ہدایت (دہرائی اور اصلاحی ٹاسک):\nبچے کی پڑھائی اور امتحان میں بہتری کے لیے ہدایت دی جاتی ہے کہ بچہ ${scopeUrdu} کو ${repUrdu} لکھ کر کل سکول آتے ہی لازمی چیک کروائے۔`

  return `\n\n${romanText}\n\n${urduText}`
}
