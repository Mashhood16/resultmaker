export interface NoticeReason {
  id: string
  title: string
  urduTitle: string
  category: 'Discipline' | 'Academics' | 'Attendance' | 'Administration' | 'Appreciation'
  description: string
  badgeColor: string
  defaultTemplate: string
  suggestedVariables: { key: string; label: string; sample: string }[]
}

// -------------------------------------------------------------
// Column 1: Work Not Done / Violation Scenarios
// -------------------------------------------------------------
export interface WorkScenario {
  id: string
  title: string
  urduTitle: string
  description: string
  defaultSubject?: string
  defaultChapter?: string
  defaultRepetition?: string
  badgeColor: string
}

export const WORK_SCENARIOS: WorkScenario[] = [
  {
    id: 'CHAPTER_HOMEWORK',
    title: 'Chapter / Homework Incomplete',
    urduTitle: 'ہوم ورک / چیپٹر نامکمل',
    description: 'Student did not complete the assigned chapter, questions, or homework.',
    defaultSubject: 'Math',
    defaultChapter: 'Chapter 3',
    defaultRepetition: '3',
    badgeColor: 'bg-amber-500/15 text-amber-600 border-amber-500/30'
  },
  {
    id: 'NOTEBOOK_NOT_BROUGHT',
    title: 'Copy / Notebook Not Brought',
    urduTitle: 'کاپی اسکول نہیں لائے',
    description: 'Student came to class without the subject notebook/copy.',
    defaultSubject: 'English',
    defaultChapter: 'Class Notebook',
    defaultRepetition: '1',
    badgeColor: 'bg-orange-500/15 text-orange-600 border-orange-500/30'
  },
  {
    id: 'CLASSWORK_INCOMPLETE',
    title: 'Classwork Incomplete / Wasted Time',
    urduTitle: 'کلاس ورک ادھورا چھوڑ دیا',
    description: 'Student failed to complete the daily classwork during lecture.',
    defaultSubject: 'Urdu',
    defaultChapter: 'Daily Lecture Work',
    defaultRepetition: '2',
    badgeColor: 'bg-yellow-500/15 text-yellow-600 border-yellow-500/30'
  },
  {
    id: 'TEST_POOR_MARKS',
    title: 'Failed / Very Poor Marks in Test',
    urduTitle: 'ٹیسٹ میں صفر یا فیل',
    description: 'Student scored unsatisfactory or zero marks in the class test.',
    defaultSubject: 'Science',
    defaultChapter: 'Chapter Test',
    defaultRepetition: 'learn_write_1',
    badgeColor: 'bg-rose-500/15 text-rose-600 border-rose-500/30'
  },
  {
    id: 'TEST_NOT_PREPARED',
    title: 'Test Not Prepared / Skipped',
    urduTitle: 'ٹیسٹ کی تیاری نہیں کی',
    description: 'Student did not prepare for the scheduled test or made excuses.',
    defaultSubject: 'Islamiat',
    defaultChapter: 'Weekly Test',
    defaultRepetition: 'learn',
    badgeColor: 'bg-red-500/15 text-red-600 border-red-500/30'
  },
  {
    id: 'TEST_TASK_INCOMPLETE',
    title: 'Test Revision Task Incomplete (ٹیسٹ ٹاسک ادھورا چھوڑا)',
    urduTitle: 'ٹیسٹ کی اضافی مشق ادھوری چھوڑی',
    description: 'Student scored below cutoff in test and was assigned revision writing, but left it incomplete on checking day.',
    defaultSubject: 'Math',
    defaultChapter: 'Chapter 3 & 4',
    defaultRepetition: '3',
    badgeColor: 'bg-amber-500/15 text-amber-600 border-amber-500/30'
  },
  {
    id: 'TEST_TASK_NOT_STARTED',
    title: 'Test Revision Task Not Even Started (کام شروع ہی نہیں کیا)',
    urduTitle: 'ٹیسٹ کی اضافی مشق شروع تک نہیں کی',
    description: 'Student was assigned revision work after test, but came on checking day with completely blank copy and zero work done.',
    defaultSubject: 'Math',
    defaultChapter: 'Chapter 3 & 4',
    defaultRepetition: '3',
    badgeColor: 'bg-rose-500/15 text-rose-600 border-rose-500/30'
  },
  {
    id: 'TEST_TASK_COPY_NOT_BROUGHT',
    title: 'Test Task Copy Not Brought (چیکنگ سے بچنے کے لیے کاپی نہیں لائے)',
    urduTitle: 'ٹیسٹ ٹاسک کی کاپی نہیں لائے',
    description: 'Student did not bring notebook to school on checking day to avoid showing unfinished test revision task.',
    defaultSubject: 'Math',
    defaultChapter: 'Chapter 3 & 4',
    defaultRepetition: '3',
    badgeColor: 'bg-orange-500/15 text-orange-600 border-orange-500/30'
  },
  {
    id: 'MISBEHAVIOR',
    title: 'Misbehavior & Disciplinary Issue',
    urduTitle: 'بدتمیزی / نظم و ضبط کی خلاف ورزی',
    description: 'Disobeyed teacher, disturbed the classroom, or fought with classmates.',
    defaultSubject: 'General',
    defaultChapter: 'Class Discipline',
    defaultRepetition: 'none',
    badgeColor: 'bg-red-600/15 text-red-600 border-red-600/30'
  },
  {
    id: 'UNIFORM_ISSUE',
    title: 'Improper Uniform / Grooming',
    urduTitle: 'نامکمل یونیفارم / حلیہ',
    description: 'Without school uniform, tie, proper shoes, or hygiene/haircut issue.',
    defaultSubject: 'School Discipline',
    defaultChapter: 'Uniform & Hygiene',
    defaultRepetition: 'none',
    badgeColor: 'bg-purple-500/15 text-purple-600 border-purple-500/30'
  },
  {
    id: 'LATE_ARRIVAL',
    title: 'Chronic Late Arrival',
    urduTitle: 'مسلسل تاخیر سے اسکول آمد',
    description: 'Student repeatedly arrives late to school.',
    defaultSubject: 'Attendance',
    defaultChapter: 'School Timing',
    defaultRepetition: 'none',
    badgeColor: 'bg-yellow-600/15 text-yellow-600 border-yellow-600/30'
  },
  {
    id: 'CUSTOM_WORK',
    title: 'Custom Task / Reason',
    urduTitle: 'دیگر مسئلہ یا کام',
    description: 'Specify any custom academic or behavioral deficiency.',
    defaultSubject: '',
    defaultChapter: '',
    defaultRepetition: 'none',
    badgeColor: 'bg-slate-500/15 text-slate-600 border-slate-500/30'
  }
]

// -------------------------------------------------------------
// Repetition / Writing Task Options
// -------------------------------------------------------------
export interface RepetitionOption {
  value: string
  label: string
  romanUrdu: string
  urdu: string
}

export const REPETITION_OPTIONS: RepetitionOption[] = [
  {
    value: '3',
    label: 'Write 3 times (3 بار لکھیں)',
    romanUrdu: '3 martaba (3 times) likh kar lana hoga',
    urdu: '3 بار (3 times) لکھ کر لانا ہوگا'
  },
  {
    value: '1',
    label: 'Write 1 time (1 بار لکھیں)',
    romanUrdu: '1 martaba (1 time) mukammal likh kar lana hoga',
    urdu: '1 بار (1 time) مکمل لکھ کر لانا ہوگا'
  },
  {
    value: '2',
    label: 'Write 2 times (2 بار لکھیں)',
    romanUrdu: '2 martaba (2 times) likh kar lana hoga',
    urdu: '2 بار (2 times) لکھ کر لانا ہوگا'
  },
  {
    value: '4',
    label: 'Write 4 times (4 بار لکھیں)',
    romanUrdu: '4 martaba (4 times) likh kar lana hoga',
    urdu: '4 بار (4 times) لکھ کر لانا ہوگا'
  },
  {
    value: '5',
    label: 'Write 5 times (5 بار لکھیں)',
    romanUrdu: '5 martaba (5 times) likh kar lana hoga',
    urdu: '5 بار (5 times) لکھ کر لانا ہوگا'
  },
  {
    value: '10',
    label: 'Write 10 times (10 بار لکھیں)',
    romanUrdu: '10 martaba (10 times) likh kar lana hoga',
    urdu: '10 بار (10 times) لکھ کر لانا ہوگا'
  },
  {
    value: 'learn_write_1',
    label: 'Learn & Write 1 time (یاد کریں + 1 بار لکھیں)',
    romanUrdu: 'zubani achi tarah yaad karke 1 martaba likhna hoga',
    urdu: 'زبانی اچھی طرح یاد کر کے 1 بار لکھنا ہوگا'
  },
  {
    value: 'learn',
    label: 'Learn by Heart / Memorize (زبانی یاد کریں)',
    romanUrdu: 'zubani mukammal yaad karke kal sunana hoga',
    urdu: 'زبانی مکمل یاد کر کے کل سنانا ہوگا'
  },
  {
    value: 'complete_only',
    label: 'Complete Missing Work (صرف نامکمل کام مکمل کریں)',
    romanUrdu: 'tamam namukammal kaam copy par mukammal karna hoga',
    urdu: 'تمام نامکمل کام کاپی پر مکمل کرنا ہوگا'
  },
  {
    value: 'none',
    label: 'None / Just Alert (کوئی تحریری ٹاسک نہیں - صرف اطلاع)',
    romanUrdu: '',
    urdu: ''
  }
]

// -------------------------------------------------------------
// Column 2: Punishment / Action Required Scenarios
// -------------------------------------------------------------
export interface PunishmentScenario {
  id: string
  title: string
  urduTitle: string
  description: string
  badgeColor: string
  defaultMeetingTiming?: string
  strictWarning: boolean
}

export const PUNISHMENT_SCENARIOS: PunishmentScenario[] = [
  {
    id: 'PARENTS_CALL_AND_WORK',
    title: 'Parents Must Come + Submit Work (والدین کی آمد + کام لازمی)',
    urduTitle: 'والدین کی اسکول آمد اور کام دونوں لازمی ہیں',
    description: 'Parents must visit school tomorrow morning and student must bring completed work.',
    defaultMeetingTiming: 'Tomorrow morning during school hours (8:30 AM to 11:00 AM)',
    strictWarning: true,
    badgeColor: 'bg-red-500/15 text-red-600 border-red-500/30'
  },
  {
    id: 'PARENTS_CALL_SCHOOL',
    title: 'Parents Must Come to School (والدین اسکول تشریف لائیں)',
    urduTitle: 'والدین کو اسکول طلب کیا گیا ہے',
    description: 'Parents are requested to visit school administration or class teacher.',
    defaultMeetingTiming: 'Tomorrow morning during school hours',
    strictWarning: false,
    badgeColor: 'bg-blue-500/15 text-blue-600 border-blue-500/30'
  },
  {
    id: 'WRITE_N_TIMES_ONLY',
    title: 'Write & Submit N Times (بہتری کے لیے لکھ کر لائیں)',
    urduTitle: 'بہتری اور مشق کے لیے کام مکمل لکھ کر لائیں',
    description: 'Student must complete the specified repetitions and submit first thing tomorrow.',
    defaultMeetingTiming: '',
    strictWarning: true,
    badgeColor: 'bg-amber-500/15 text-amber-600 border-amber-500/30'
  },
  {
    id: 'NO_CLASS_ENTRY_WORK',
    title: 'No Class Entry Without Work (بغیر کام کلاس میں داخلہ بند)',
    urduTitle: 'کام مکمل دکھائے بغیر کلاس میں بیٹھنے کی اجازت نہیں ہوگی',
    description: 'Student will strictly not be permitted inside the classroom until work is shown.',
    defaultMeetingTiming: '',
    strictWarning: true,
    badgeColor: 'bg-rose-500/15 text-rose-600 border-rose-500/30'
  },
  {
    id: 'NO_CLASS_ENTRY_PARENTS',
    title: 'No Class Entry Without Parents (والدین کے بغیر کلاس داخلہ بند)',
    urduTitle: 'والدین کے آنے تک بچے کو کلاس میں نہیں بٹھایا جائے گا',
    description: 'Student will be held in admin office until parent physically visits school.',
    defaultMeetingTiming: 'Tomorrow morning before 8:30 AM',
    strictWarning: true,
    badgeColor: 'bg-purple-500/15 text-purple-600 border-purple-500/30'
  },
  {
    id: 'DETENTION_STAY_BACK',
    title: 'After-School Detention (چھٹی کے بعد اسکول میں رکنا ہوگا)',
    urduTitle: 'چھٹی کے بعد اسکول میں رک کر کام مکمل کرنا ہوگا',
    description: 'Student will be detained for 45 minutes after final bell to finish pending work.',
    defaultMeetingTiming: '',
    strictWarning: false,
    badgeColor: 'bg-indigo-500/15 text-indigo-600 border-indigo-500/30'
  },
  {
    id: 'SUBMIT_TOMORROW_MORNING',
    title: 'Submit Tomorrow (کل کام جمع کروائیں / چیک کروائیں)',
    urduTitle: 'کل کام جمع کروانا ہے (کل چیک ہو گا)',
    description: 'Deadline to submit completed work tomorrow.',
    defaultMeetingTiming: '',
    strictWarning: true,
    badgeColor: 'bg-orange-500/15 text-orange-600 border-orange-500/30'
  },
  {
    id: 'SIGN_DIARY_DAILY',
    title: 'Parents Must Sign Diary Daily (روزانہ ڈائری پر دستخط کریں)',
    urduTitle: 'والدین روزانہ ہوم ورک ڈائری چیک کر کے دستخط کریں',
    description: 'Parents must supervise studies and put daily signature on homework diary.',
    defaultMeetingTiming: '',
    strictWarning: false,
    badgeColor: 'bg-teal-500/15 text-teal-600 border-teal-500/30'
  },
  {
    id: 'FINAL_WARNING',
    title: 'Final Written Warning (آخری تحریری وارننگ)',
    urduTitle: 'آخری تحریری وارننگ جاری کی جاتی ہے',
    description: 'Official final warning before suspension.',
    defaultMeetingTiming: 'Tomorrow morning',
    strictWarning: true,
    badgeColor: 'bg-red-700/15 text-red-700 border-red-700/30'
  },
  {
    id: 'SUPERVISION_REMINDER',
    title: 'Parental Guidance & Attention (والدین کی خصوصی توجہ کی درخواست)',
    urduTitle: 'گھر پر خصوصی توجہ اور نگرانی کی درخواست',
    description: 'Polite reminder for parents to check child’s copies and ensure regular study.',
    defaultMeetingTiming: '',
    strictWarning: false,
    badgeColor: 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30'
  },
  {
    id: 'CUSTOM_PUNISHMENT',
    title: 'Custom Action / Instruction',
    urduTitle: 'دیگر کارروائی یا ہدایت',
    description: 'Specify any custom disciplinary measure or instructions.',
    defaultMeetingTiming: '',
    strictWarning: false,
    badgeColor: 'bg-slate-500/15 text-slate-600 border-slate-500/30'
  }
]

// -------------------------------------------------------------
// Meeting Timing Presets
// -------------------------------------------------------------
export const MEETING_TIME_PRESETS = [
  'Tomorrow morning during school hours (8:30 AM to 11:30 AM)',
  'Tomorrow morning at 8:30 AM sharp',
  'Tomorrow morning at 9:00 AM',
  'Tomorrow morning during break time (11:00 AM)',
  'Tomorrow morning first period',
  'Urgent: Visit school today / tomorrow'
]

// -------------------------------------------------------------
// Dynamic Bilingual Notice Builder
// -------------------------------------------------------------
export interface NoticeBuilderInput {
  workScenarioId: string
  subject: string
  chapter: string
  repetitionValue: string
  customWorkText?: string
  punishmentScenarioId: string
  meetingTiming?: string
  customPunishmentText?: string
  strictWarningNoEntry?: boolean
  callParents?: boolean
}

export function buildDynamicNoticeTemplate(input: NoticeBuilderInput): string {
  const {
    workScenarioId,
    subject = '',
    chapter = '',
    repetitionValue = '3',
    customWorkText = '',
    punishmentScenarioId,
    meetingTiming = '',
    customPunishmentText = '',
    strictWarningNoEntry = false,
    callParents = false
  } = input

  const rep = REPETITION_OPTIONS.find(r => r.value === repetitionValue) || REPETITION_OPTIONS[0]
  const subjectDisplay = subject.trim() ? subject.trim() : 'Subject'
  const chapterDisplay = chapter.trim() ? chapter.trim() : 'assigned work'

  // Build Roman Urdu paragraph
  let romanUrduDeficiency = ''
  let urduDeficiency = ''

  switch (workScenarioId) {
    case 'CHAPTER_HOMEWORK':
      romanUrduDeficiency = `aap ke bache {studentName} (Class {className}) ne ${subjectDisplay} ke "${chapterDisplay}" ka kaam mukammal nahi kiya.`
      urduDeficiency = `آپ کے بچے {studentUrduName} نے ${subjectDisplay} کے "${chapterDisplay}" کا کام مکمل نہیں کیا۔`
      break
    case 'NOTEBOOK_NOT_BROUGHT':
      romanUrduDeficiency = `aap ka bacha {studentName} (Class {className}) aaj ${subjectDisplay} ki notebook/copy (${chapterDisplay}) school nahi laya.`
      urduDeficiency = `آپ کا بچہ {studentUrduName} آج ${subjectDisplay} کی کاپی (${chapterDisplay}) سکول نہیں لایا۔`
      break
    case 'CLASSWORK_INCOMPLETE':
      romanUrduDeficiency = `aap ke bache {studentName} (Class {className}) ne aaj classroom mein ${subjectDisplay} ka kaam (${chapterDisplay}) adhoora chora aur waqt zaya kiya.`
      urduDeficiency = `آپ کے بچے {studentUrduName} نے آج کلاس روم میں ${subjectDisplay} کا کام (${chapterDisplay}) ادھورا چھوڑا اور وقت ضائع کیا۔`
      break
    case 'TEST_POOR_MARKS':
      romanUrduDeficiency = `aap ke bache {studentName} (Class {className}) ne ${subjectDisplay} ke test (${chapterDisplay}) mein intehai na-tasallibakhsh karkardagi ka muzahira kiya aur zero/bohat kam marks hasil kiye.`
      urduDeficiency = `آپ کے بچے {studentUrduName} نے ${subjectDisplay} کے ٹیسٹ (${chapterDisplay}) میں انتہائی ناقص کارکردگی کا مظاہرہ کیا اور صفر / بہت کم نمبر لیے۔`
      break
    case 'TEST_NOT_PREPARED':
      romanUrduDeficiency = `aap ke bache {studentName} (Class {className}) ne ${subjectDisplay} ke test (${chapterDisplay}) ki koi tayari nahi ki aur laparwahi ka muzahira kiya.`
      urduDeficiency = `آپ کے بچے {studentUrduName} نے ${subjectDisplay} کے ٹیسٹ (${chapterDisplay}) کی کوئی تیاری نہیں کی اور لاپرواہی کا مظاہرہ کیا۔`
      break
    case 'TEST_TASK_INCOMPLETE':
      romanUrduDeficiency = `aap ke bache {studentName} (Class {className}) ko ${subjectDisplay} ke test mein kam marks aane par "${chapterDisplay}" ka kaam ${rep.romanUrdu ? `${rep.romanUrdu} ka zaroori revision task` : 'likhne ka task'} diya gaya tha. Aaj checking ke waqt bache ka ye kaam mukammal nahi tha aur us ne adhoora chora hai.`
      urduDeficiency = `آپ کے بچے {studentUrduName} کو ${subjectDisplay} کے ٹیسٹ میں کم نمبر آنے پر "${chapterDisplay}" کا کام ${rep.urdu ? `${rep.urdu} کا ضروری ٹاسک` : 'لکھنے کا ٹاسک'} دیا گیا تھا۔ آج چیکنگ کے وقت بچے کا یہ کام نامکمل تھا اور اس نے ادھورا چھوڑا ہے۔`
      break
    case 'TEST_TASK_NOT_STARTED':
      romanUrduDeficiency = `aap ke bache {studentName} (Class {className}) ko ${subjectDisplay} ke test mein kam marks aane par "${chapterDisplay}" ka kaam ${rep.romanUrdu ? `${rep.romanUrdu} ka zaroori revision task` : 'likhne ka task'} diya gaya tha. Intehai afsos ke sath muttala kiya jata hai ke aaj checking ke din bache ne ye kaam shuru tak nahi kiya aur copy bilkul khali chori hai.`
      urduDeficiency = `آپ کے بچے {studentUrduName} کو ${subjectDisplay} کے ٹیسٹ میں کم نمبر آنے پر "${chapterDisplay}" کا کام ${rep.urdu ? `${rep.urdu} کا ضروری ٹاسک` : 'لکھنے کا ٹاسک'} دیا گیا تھا۔ انتہائی افسوس کے ساتھ مطلع کیا جاتا ہے کہ آج چیکنگ کے دن بچے نے یہ کام شروع تک نہیں کیا اور کاپی بالکل خالی چھوڑی ہے۔`
      break
    case 'TEST_TASK_COPY_NOT_BROUGHT':
      romanUrduDeficiency = `aap ke bache {studentName} (Class {className}) ko ${subjectDisplay} ke test mein kam marks aane par "${chapterDisplay}" ka kaam ${rep.romanUrdu ? `${rep.romanUrdu} ka zaroori revision task` : 'likhne ka task'} diya gaya tha. Aaj checking ke din bacha checking se bachne ke liye copy hi school nahi laya.`
      urduDeficiency = `آپ کے بچے {studentUrduName} کو ${subjectDisplay} کے ٹیسٹ میں کم نمبر آنے پر "${chapterDisplay}" کا کام ${rep.urdu ? `${rep.urdu} کا ضروری ٹاسک` : 'لکھنے کا ٹاسک'} دیا گیا تھا۔ آج چیکنگ کے دن بچہ چیکنگ سے بچنے کے لیے کاپی ہی سکول نہیں لایا۔`
      break
    case 'MISBEHAVIOR':
      romanUrduDeficiency = `aap ke bache {studentName} (Class {className}) ka rawaiyya aaj school mein ghair munasib (misbehavior / indiscipline) raha aur classroom ke mahool ko mutasir kiya.`
      urduDeficiency = `آپ کے بچے {studentUrduName} کا رویہ آج سکول میں نامناسب رہا اور اس نے کلاس کے نظم و ضبط کو متاثر کیا۔`
      break
    case 'UNIFORM_ISSUE':
      romanUrduDeficiency = `aap ka bacha {studentName} (Class {className}) aaj mukammal aur munasib school uniform mein nahi tha (${chapterDisplay || 'Uniform / Grooming'}).`
      urduDeficiency = `آپ کا بچہ {studentUrduName} آج مکمل اور معیاری یونیفارم میں نہیں تھا (${chapterDisplay || 'یونیفارم / حلیہ'})۔`
      break
    case 'LATE_ARRIVAL':
      romanUrduDeficiency = `aap ka bacha {studentName} (Class {className}) musalsal school waqt par nahi pohanch raha aur subah late hota hai.`
      urduDeficiency = `آپ کا بچہ {studentUrduName} مسلسل سکول تاخیر سے آ رہا ہے جس سے پڑھائی کا شدید حرج ہو رہا ہے۔`
      break
    case 'CUSTOM_WORK':
    default:
      romanUrduDeficiency = customWorkText.trim()
        ? `aap ke bache {studentName} (Class {className}) ke hawalay se muttala kiya jata hai ke: ${customWorkText.trim()}.`
        : `aap ke bache {studentName} (Class {className}) ne matlooba talimi kaam mukammal nahi kiya.`
      urduDeficiency = customWorkText.trim()
        ? `آپ کے بچے {studentUrduName} کے حوالے سے مطلع کیا جاتا ہے کہ: ${customWorkText.trim()}۔`
        : `آپ کے بچے {studentUrduName} نے مطلوبہ تعلیمی کام مکمل نہیں کیا۔`
      break
  }

  // Build Task / Repetition Clause
  let romanUrduTask = ''
  let urduTask = ''

  if (['TEST_TASK_INCOMPLETE', 'TEST_TASK_NOT_STARTED', 'TEST_TASK_COPY_NOT_BROUGHT'].includes(workScenarioId)) {
    romanUrduTask = `\n\n📌 Zaroori Hidayat: Waldein bache se ye kaam mukammal karwa kar kal jama karwayen (ye kaam kal check ho ga).`
    urduTask = `\n\n📌 ضروری ہدایت: والدین بچے سے یہ کام مکمل کروا کر کل جمع کروائیں (یہ کام کل چیک ہو گا)۔`
  } else if (rep.value !== 'none' && rep.romanUrdu) {
    romanUrduTask = `\n\n📌 Zaroori Task (Revision / Home Task): Bache ko ye kaam ${rep.romanUrdu} aur kal jama karwana hoga (kal check ho ga).`
    urduTask = `\n\n📌 ضروری ٹاسک (ہوم ٹاسک / دہرائی): بچے کو یہ کام ${rep.urdu} اور کل جمع کروانا ہوگا (کل چیک ہو گا)۔`
  }

  // Build Consequence / Action Clause
  let romanUrduAction = ''
  let urduAction = ''

  const meetingTimeClean = meetingTiming.trim() ? meetingTiming.trim() : 'kal school timing mein'
  const meetingTimeUrdu = meetingTiming.trim() ? meetingTiming.trim() : 'کل سکول اوقات میں'

  switch (punishmentScenarioId) {
    case 'PARENTS_CALL_AND_WORK':
      if (callParents) {
        romanUrduAction = `\n\n🚨 Zaroori Action: Waldein ${meetingTimeClean} principal / class teacher se mulaqat ke liye lazmi tashreef layein aur bache ka mukammal kaam hamrah layein.`
        urduAction = `\n\n🚨 ضروری کارروائی: والدین ${meetingTimeUrdu} پرنسپل / کلاس ٹیچر سے ملاقات کے لیے لازمی تشریف لائیں اور بچے کا مکمل کام ساتھ لائیں۔`
      } else {
        romanUrduAction = `\n\n📌 Hidayat: Waldein bache se ye kaam mukammal karwa kar kal jama karwayen (ye kaam kal check ho ga).`
        urduAction = `\n\n📌 ہدایت: والدین بچے سے یہ کام مکمل کروا کر کل جمع کروائیں (یہ کام کل چیک ہو گا)۔`
      }
      break
    case 'PARENTS_CALL_SCHOOL':
      if (callParents) {
        romanUrduAction = `\n\n🚨 Waldein ki Mulaqat: Waldein se iltamas hai ke bache ki talimi karkardagi ke silsile mein ${meetingTimeClean} school tashreef layein aur mulaqat karein.`
        urduAction = `\n\n🚨 والدین کی ملاقات: والدین سے التماس ہے کہ بچے کے تعلیمی معاملات پر گفتگو کے لیے ${meetingTimeUrdu} سکول تشریف لائیں۔`
      } else {
        romanUrduAction = `\n\n💡 Tawajah: Waldein bache ki parhai aur karkardagi par ghar mein makhsoos tawajah dein.`
        urduAction = `\n\n💡 توجہ: والدین بچے کی پڑھائی اور کارکردگی پر گھر میں خصوصی توجہ دیں۔`
      }
      break
    case 'WRITE_N_TIMES_ONLY':
      romanUrduAction = `\n\n⚠️ Hidayat: Ye kaam kal jama karwana hai (kal check ho ga).`
      urduAction = `\n\n⚠️ ہدایت: یہ کام کل جمع کروانا ہے (کل چیک ہو گا)۔`
      break
    case 'NO_CLASS_ENTRY_WORK':
      romanUrduAction = `\n\n🚫 Notice: Kaam mukammal check karwaye baghair bache ko class mein baithne ki ijazat hargiz nahi di jaye gi (ye kaam kal check ho ga).`
      urduAction = `\n\n🚫 نوٹس: کام مکمل چیک کروائے بغیر بچے کو کلاس میں بیٹھنے کی ہرگز اجازت نہیں دی جائے گی (یہ کام کل چیک ہو گا)۔`
      break
    case 'NO_CLASS_ENTRY_PARENTS':
      if (callParents) {
        romanUrduAction = `\n\n🚫 Strict Warning: Waldein ke school tashreef laane aur mulaqat karne tak bache ko class mein baithne ki ijazat nahi hogi.`
        urduAction = `\n\n🚫 سخت تنبیہ: والدین کے سکول تشریف لانے اور ملاقات کرنے تک بچے کو کلاس میں بیٹھنے کی اجازت نہیں ہوگی۔`
      } else {
        romanUrduAction = `\n\n🚫 Notice: Kaam mukammal check karwaye baghair bache ko class mein baithne ki ijazat hargiz nahi di jaye gi (ye kaam kal check ho ga).`
        urduAction = `\n\n🚫 نوٹس: کام مکمل چیک کروائے بغیر بچے کو کلاس میں بیٹھنے کی ہرگز اجازت نہیں دی جائے گی (یہ کام کل چیک ہو گا)۔`
      }
      break
    case 'DETENTION_STAY_BACK':
      romanUrduAction = `\n\n⏱️ Detention Notice: Bache ko chutti ke baad 45 minute school mein rok kar ye kaam mukammal karwaya jaye ga.`
      urduAction = `\n\n⏱️ ڈٹینشن نوٹس: بچے کو چھٹی کے بعد 45 منٹ سکول میں روک کر کام مکمل کروایا جائے گا۔`
      break
    case 'SUBMIT_TOMORROW_MORNING':
      romanUrduAction = `\n\n⏰ Deadline: Kal ye kaam jama karwana hai (kal check ho ga).`
      urduAction = `\n\n⏰ ڈیڈ لائن: کل یہ کام جمع کروانا ہے (کل چیک ہو گا)۔`
      break
    case 'SIGN_DIARY_DAILY':
      romanUrduAction = `\n\n✍️ Waldein ki Nigrani: Waldein rozana bache ki school diary aur copies check karein aur baqaidgi se dastakhat karein.`
      urduAction = `\n\n✍️ والدین کی نگرانی: والدین روزانہ بچے کی سکول ڈائری اور کاپیاں چیک کریں اور باقاعدگی سے دستخط فرمائیں۔`
      break
    case 'FINAL_WARNING':
      romanUrduAction = `\n\n🔴 Akhri Warning: Ye aakhri tehreeri warning hai. Dobara aisi shikayat par bache ko school se suspend kar diya jaye ga.`
      urduAction = `\n\n🔴 آخری وارننگ: یہ آخری تحریری وارننگ ہے۔ دوبارہ ایسی شکایت پر بچے کو سکول سے معطل کر دیا جائے گا۔`
      break
    case 'SUPERVISION_REMINDER':
      romanUrduAction = `\n\n💡 Request: Waldein se guzarish hai ke bache ki parhai par ghar mein makhsoos waqt dein taake bache ka mustaqbil behtar ho sakay.`
      urduAction = `\n\n💡 التماس: والدین سے گزارش ہے کہ بچے کی پڑھائی پر گھر میں خصوصی توجہ دیں تاکہ اس کا مستقبل بہتر ہو سکے۔`
      break
    case 'CUSTOM_PUNISHMENT':
    default:
      if (customPunishmentText.trim()) {
        romanUrduAction = `\n\n🚨 Action: ${customPunishmentText.trim()}`
        urduAction = `\n\n🚨 کارروائی: ${customPunishmentText.trim()}`
      }
      break
  }

  // If callParents toggle is ON and the scenario didn't already output a meeting clause, append it!
  if (callParents && !['PARENTS_CALL_AND_WORK', 'PARENTS_CALL_SCHOOL', 'NO_CLASS_ENTRY_PARENTS'].includes(punishmentScenarioId)) {
    romanUrduAction += `\n\n🚨 Waldein ki Mulaqat: Waldein se iltamas hai ke bache ki talimi karkardagi ke silsile mein ${meetingTimeClean} school tashreef layein aur mulaqat karein.`
    urduAction += `\n\n🚨 والدین کی ملاقات: والدین سے التماس ہے کہ بچے کے تعلیمی معاملات پر گفتگو کے لیے ${meetingTimeUrdu} سکول تشریف لائیں۔`
  }

  // If strict warning is checked and not already mentioned
  if (strictWarningNoEntry && punishmentScenarioId !== 'NO_CLASS_ENTRY_WORK' && punishmentScenarioId !== 'NO_CLASS_ENTRY_PARENTS') {
    romanUrduAction += `\n(Wazeh rahe ke hidayat par amal na hone ki soorat mein bache ko class mein baithne ki ijazat nahi di jaye gi).`
    urduAction += `\n(واضح رہے کہ ہدایت پر عمل نہ ہونے کی صورت میں بچے کو کلاس میں بیٹھنے کی اجازت نہیں دی جائے گی)۔`
  }

  const finalRomanUrdu = `Assalam o Alaikum! Barae meharbani muttala rahein ke ${romanUrduDeficiency}${romanUrduTask}${romanUrduAction}`
  const finalUrdu = `السلام علیکم! براہ مہربانی مطلع رہیں کہ ${urduDeficiency}${urduTask}${urduAction}`

  return `${finalRomanUrdu}\n\n${finalUrdu}`
}

// -------------------------------------------------------------
// Legacy Notice Reasons List for backward compatibility
// -------------------------------------------------------------
export const NOTICE_REASONS: NoticeReason[] = [
  {
    id: 'WORK_INCOMPLETE',
    title: 'Work Incomplete & Chapter Penalty',
    urduTitle: 'ہوم ورک / سبق نامکمل اور اصلاحی کارروائی',
    category: 'Academics',
    description: 'Work not done (e.g. Chapter to write 3 times) and consequence (parents must visit).',
    badgeColor: 'bg-amber-500/15 text-amber-600 border-amber-500/30',
    suggestedVariables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'date', label: 'Date', sample: '30 Nov 2026' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultTemplate: `Assalam o Alaikum! Barae meharbani muttala rahein ke aap ke bache {studentName} (Class {className}) ne aaj ka matlooba kaam mukammal nahi kiya.

📌 Zaroori Task (Revision / Home Task): Bache ko ye kaam 3 martaba (3 times) likh kar kal jama karwana hoga (ye kaam kal check ho ga).

🚨 Zaroori Action: Waldein kal subah school timing mein principal / class teacher se mulaqat ke liye lazmi tashreef layein. Kaam mukammal na hone aur waldein ke na aane ki soorat mein bache ko class mein baithne ki ijazat nahi di jaye gi.

السلام علیکم! براہ مہربانی مطلع رہیں کہ آپ کے بچے {studentUrduName} نے آج کا مطلوبہ کام مکمل نہیں کیا۔

📌 ضروری ٹاسک (ہوم ٹاسک / دہرائی): بچے کو یہ کام 3 بار (3 times) لکھ کر کل جمع کروانا ہوگا (یہ کام کل چیک ہو گا)۔

🚨 ضروری کارروائی: والدین کل صبح سکول اوقات میں پرنسپل / کلاس ٹیچر سے ملاقات کے لیے لازمی تشریف لائیں۔ کام مکمل نہ ہونے اور والدین کی عدم تشریف آوری کی صورت میں بچے کو کلاس میں بیٹھنے کی اجازت نہیں دی جائے گی۔`
  },
  {
    id: 'MISBEHAVIOR',
    title: 'Misbehavior / Discipline Issue',
    urduTitle: 'بدتمیزی / نظم و ضبط کی خلاف ورزی',
    category: 'Discipline',
    description: 'Student showed unruly behavior, disobedience, or disturbed the class.',
    badgeColor: 'bg-red-500/15 text-red-600 border-red-500/30',
    suggestedVariables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'date', label: 'Date', sample: '30 Nov 2026' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultTemplate: `Assalam o Alaikum! Barae meharbani muttala rahein ke aap ke bache {studentName} (Class {className}) ka rawaiyya aaj school mein ghair munasib (misbehavior / indiscipline) raha aur us ne classroom ke mahool ko mutasir kiya.

🚨 Zaroori Action: Waldein kal subah school timing mein principal / class teacher se mulaqat ke liye lazmi tashreef layein.

السلام علیکم! براہ مہربانی مطلع رہیں کہ آپ کے بچے {studentUrduName} کا رویہ آج سکول میں نامناسب رہا اور اس نے کلاس کے نظم و ضبط کو متاثر کیا۔

🚨 ضروری کارروائی: والدین کل صبح سکول اوقات میں پرنسپل / کلاس ٹیچر سے ملاقات کے لیے لازمی تشریف لائیں۔`
  },
  {
    id: 'PARENT_MEETING',
    title: 'Call to School / Parent Meeting',
    urduTitle: 'والدین کو سکول طلب کرنا',
    category: 'Administration',
    description: 'Requesting parents to visit the school administration or class teacher.',
    badgeColor: 'bg-blue-500/15 text-blue-600 border-blue-500/30',
    suggestedVariables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultTemplate: `Assalam o Alaikum! Muazzaz waldein, bache {studentName} (Class {className}) ki parhai aur karkardagi ke silsile mein barae meharbani kal school timing mein tashreef layein aur principal/teacher se mulaqat karein.\n\nالسلام علیکم! معزز والدین، بچے {studentUrduName} کے تعلیمی معاملات اور کارکردگی پر گفتگو کے لیے کل سکول تشریف لائیں اور پرنسپل / استاد سے ملاقات کریں۔`
  },
  {
    id: 'UNIFORM_ISSUE',
    title: 'Improper Uniform / Cleanliness',
    urduTitle: 'یونیفارم / صفائی کا مسئلہ',
    category: 'Discipline',
    description: 'Student arrived without proper school uniform, tie, shoes, or hygiene.',
    badgeColor: 'bg-purple-500/15 text-purple-600 border-purple-500/30',
    suggestedVariables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultTemplate: `Assalam o Alaikum! Aap ka bacha {studentName} (Class {className}) aaj mukammal / munasib uniform mein nahi tha. Barae meharbani is baat ka khayal rakhein ke bacha rozana saaf suthre aur mukammal school uniform mein school aaye.\n\nالسلام علیکم! آپ کا بچہ {studentUrduName} آج مکمل / مناسب یونیفارم میں نہیں تھا۔ براہ مہربانی اس بات کا خیال رکھیں کہ بچہ روزانہ صاف ستھرے اور مکمل یونیفارم میں سکول آئے۔`
  },
  {
    id: 'LATE_ARRIVAL',
    title: 'Late Arrival / Punctuality',
    urduTitle: 'سکول میں دیر سے آمد',
    category: 'Attendance',
    description: 'Student arrived late to school, missing first period.',
    badgeColor: 'bg-yellow-500/15 text-yellow-600 border-yellow-500/30',
    suggestedVariables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'date', label: 'Date', sample: '30 Nov 2026' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultTemplate: `Assalam o Alaikum! Aap ka bacha {studentName} (Class {className}) aaj school waqt par nahi pohancha aur late tha. Barae meharbani bache ko pabandi-e-waqt ki aadat dalwayen taake parhai ka harj na ho.\n\nالسلام علیکم! آپ کا بچہ {studentUrduName} آج سکول وقت پر نہیں پہنچا اور تاخیر سے آیا۔ براہ مہربانی بچے کو پابندیٔ وقت کی تلقین کریں تاکہ پڑھائی کا حرج نہ ہو۔`
  },
  {
    id: 'UNANNOUNCED_ABSENCE',
    title: 'Unannounced Absence / Truancy',
    urduTitle: 'بغیر اطلاع غیر حاضری',
    category: 'Attendance',
    description: 'Student was absent without submitting any leave application.',
    badgeColor: 'bg-orange-500/15 text-orange-600 border-orange-500/30',
    suggestedVariables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'date', label: 'Date', sample: '30 Nov 2026' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultTemplate: `Assalam o Alaikum! Aap ka bacha {studentName} (Class {className}) aaj baghair kisi itla ya application ke school se ghair hazir hai. Barae meharbani ghair haziri ki wajah se school ko aagah karein.\n\nالسلام علیکم! آپ کا بچہ {studentUrduName} آج بغیر کسی پیشگی اطلاع یا رخصت کی درخواست کے سکول سے غیر حاضر ہے۔ براہ مہربانی غیر حاضری کی وجہ سے سکول کو مطلع فرمائیں۔`
  },
  {
    id: 'FEE_REMINDER',
    title: 'Fee Dues Reminder',
    urduTitle: 'فیس یاد دہانی',
    category: 'Administration',
    description: 'Reminder to clear pending school fees and monthly dues.',
    badgeColor: 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30',
    suggestedVariables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultTemplate: `Assalam o Alaikum! Muazzaz waldein, {studentName} (Class {className}) ki baqaya school fees barae meharbani jald az jald accounts office mein jama karwa dein taake talimi silsila baghair kisi rukawat ke jari rahe. Shukriya.\n\nالسلام علیکم! معزز والدین، {studentUrduName} کی بقایا سکول فیس براہ مہربانی جلد از جلد جمع کروا دیں تاکہ تعلیمی سلسلہ جاری رہے۔ شکریہ۔`
  },
  {
    id: 'APPRECIATION',
    title: 'Praise & Good Conduct',
    urduTitle: 'شاباش اور تعریف',
    category: 'Appreciation',
    description: 'Appreciating student for excellent performance, good manners, or helpfulness.',
    badgeColor: 'bg-teal-500/15 text-teal-600 border-teal-500/30',
    suggestedVariables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultTemplate: `Assalam o Alaikum! Hamein ye batate hue nihayat khushi ho rahi hai ke aap ke bache {studentName} (Class {className}) ne aaj behtareen karkardagi aur shaista rawaiyya dikhaya hai. Bohat bohat shabash!\n\nالسلام علیکم! ہمیں یہ بتاتے ہوئے نہایت خوشی ہو رہی ہے کہ آپ کے بچے {studentUrduName} نے بہترین کارکردگی اور شائستہ اخلاق کا مظاہرہ کیا ہے۔ بہت بہت شاباش!`
  },
  {
    id: 'CUSTOM',
    title: 'Custom / General Notice',
    urduTitle: 'عام یا خصوصی اطلاع',
    category: 'Administration',
    description: 'Write any custom announcement, instruction, or notice for selected parents.',
    badgeColor: 'bg-slate-500/15 text-slate-600 border-slate-500/30',
    suggestedVariables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'date', label: 'Date', sample: '30 Nov 2026' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultTemplate: `Assalam o Alaikum! Muazzaz waldein, bache {studentName} (Class {className}) ke hawalay se zaroori itla di jaati hai ke barae meharbani school hidayat par tawajah dein.\n\nالسلام علیکم! معزز والدین، بچے {studentUrduName} کے حوالے سے ضروری اطلاع دی جاتی ہے۔ براہ مہربانی توجہ فرمائیں۔`
  }
]

export function formatNoticeTemplate(
  templateContent: string,
  variables: Record<string, string | number | null | undefined>
): string {
  return templateContent.replace(/\{(\w+)\}/g, (match, key) => {
    const val = variables[key]
    if (val !== undefined && val !== null) {
      return String(val)
    }
    return match
  })
}
