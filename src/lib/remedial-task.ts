export interface RemedialTaskConfig {
  enabled: boolean
  thresholdMarks: number
  syllabusScope: 'full' | 'half' | 'custom'
  customChapters?: string
  repetitions: '1' | '2' | '3' | '4' | '5'
  callParents?: boolean
}

/**
 * Builds the respectful, educational remedial / revision message clause.
 * STRICT RULE: Absolutely NO use of words "punishment", "saza", or "سزا".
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

  let romanText = `📌 Zaroori Hidayat (Revision Task):\nBache ki parhai aur test mein behtari ke liye hidayat di jaati hai ke bacha ${scopeRoman} ko ${repRoman} likh kar kal school aate hi check karwaye.`
  let urduText = `📌 ضروری ہدایت (دہرائی اور اصلاحی ٹاسک):\nبچے کی پڑھائی اور امتحان میں بہتری کے لیے ہدایت دی جاتی ہے کہ بچہ ${scopeUrdu} کو ${repUrdu} لکھ کر کل سکول آتے ہی لازمی چیک کروائے۔`

  if (config.callParents) {
    romanText += ` Waldein kal subah school timing mein principal / class teacher se mulaqat ke liye bhi tashreef layein.`
    urduText += ` والدین کل صبح سکول اوقات میں پرنسپل / کلاس ٹیچر سے ملاقات کے لیے بھی تشریف لائیں۔`
  }

  return `\n\n${romanText}\n\n${urduText}`
}
