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

export const NOTICE_REASONS: NoticeReason[] = [
  {
    id: 'MISBEHAVIOR',
    title: 'Misbehavior / Discipline Issue',
    urduTitle: 'بدتمیزی / نظم و ضبط',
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
    defaultTemplate: `Assalam o Alaikum! Barae meharbani muttala rahein ke aap ke bache {studentName} (Class {className}) ka rawaiyya aaj school mein ghair munasib (misbehavior / indiscipline) raha aur us ne classroom ke mahool ko mutasir kiya. Barae meharbani bache ko samjhayein aur ghar par is baat ki takeed karein.\n\nالسلام علیکم! براہ مہربانی مطلع رہیں کہ آپ کے بچے {studentUrduName} کا رویہ آج سکول میں نامناسب / غیر اخلاقی رہا۔ براہ مہربانی بچے کو سمجھائیں اور تنبیہ کریں تاکہ آئندہ ایسا نہ ہو۔`
  },
  {
    id: 'WORK_INCOMPLETE',
    title: 'Incomplete Work / Homework Missing',
    urduTitle: 'ہوم ورک / کلاس ورک نامکمل',
    category: 'Academics',
    description: 'Student did not complete assigned homework or classroom tasks.',
    badgeColor: 'bg-amber-500/15 text-amber-600 border-amber-500/30',
    suggestedVariables: [
      { key: 'studentName', label: 'Student Name', sample: 'Muhammad Ali' },
      { key: 'studentUrduName', label: 'Urdu Name', sample: 'محمد علی' },
      { key: 'className', label: 'Class', sample: 'Class 10' },
      { key: 'date', label: 'Date', sample: '30 Nov 2026' },
      { key: 'schoolName', label: 'School Name', sample: 'The Knowledge Academy' }
    ],
    defaultTemplate: `Assalam o Alaikum! Aap ke bache {studentName} (Class {className}) ne aaj ka matlooba kaam (homework/classwork) mukammal nahi kiya. Barae meharbani bache ki parhai par tawajah dein aur kaam mukammal karwa kar school bhejein.\n\nالسلام علیکم! آپ کے بچے {studentUrduName} نے آج کا مطلوبہ ہوم ورک / کلاس ورک مکمل نہیں کیا۔ براہ مہربانی بچے کی پڑھائی پر توجہ دیں اور کام مکمل کروائیں۔`
  },
  {
    id: 'LATE_ARRIVAL',
    title: 'Late Arrival / Punctuality',
    urduTitle: 'سکول میں دیر سے آمد',
    category: 'Attendance',
    description: 'Student arrived late to school, missing assembly or first period.',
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
