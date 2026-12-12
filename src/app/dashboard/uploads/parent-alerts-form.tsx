'use client'

import { useState, useEffect, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { 
  BellRing, 
  Send, 
  Search, 
  Loader2, 
  Check, 
  Sparkles, 
  AlertCircle, 
  Users, 
  MessageSquare,
  Eye,
  Info,
  BookOpen,
  AlertTriangle,
  RotateCcw,
  Clock,
  ShieldAlert,
  HelpCircle,
  School,
  CheckCircle2
} from 'lucide-react'
import { toast } from 'sonner'
import { Class, Student } from '@prisma/client'
import { 
  WORK_SCENARIOS, 
  REPETITION_OPTIONS, 
  PUNISHMENT_SCENARIOS, 
  MEETING_TIME_PRESETS,
  buildDynamicNoticeTemplate,
  formatNoticeTemplate 
} from '@/lib/notice-reasons'
import { sendParentNoticeAction } from '../notice-actions'
import { getStudentsByClassId } from '../manual-entry-actions'
import { compareRollNumbers } from '@/lib/sort-utils'
import { ConfirmCallParentsModal } from '@/components/confirm-call-parents-modal'
import { SenderModeToggle, SenderMode } from '@/components/sender-mode-toggle'

interface ParentAlertsFormProps {
  classes: Class[]
  schoolName?: string
  isSchoolAdmin?: boolean
  personalSenderName?: string
  schoolDisplayName?: string
}

const COMMON_SUBJECTS = ['Math', 'English', 'Urdu', 'Science', 'Islamiat', 'Computer', 'Physics', 'Chemistry', 'Biology', 'Pak Studies', 'History', 'Geography']

export function ParentAlertsForm({
  classes,
  schoolName = 'School Administration',
  isSchoolAdmin = false,
  personalSenderName = schoolName,
  schoolDisplayName = schoolName,
}: ParentAlertsFormProps) {
  const [senderMode, setSenderMode] = useState<SenderMode>('personal')
  const [selectedClassId, setSelectedClassId] = useState('')
  const [students, setStudents] = useState<Student[]>([])
  const [isLoadingStudents, setIsLoadingStudents] = useState(false)
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set())
  const [search, setSearch] = useState('')

  // -------------------------------------------------------------
  // Column 1: Work Not Done / Violation State
  // -------------------------------------------------------------
  const [workScenarioId, setWorkScenarioId] = useState<string>('CHAPTER_HOMEWORK')
  const [subject, setSubject] = useState('Math')
  const [chapter, setChapter] = useState('Chapter 3')
  const [repetitionValue, setRepetitionValue] = useState('3')
  const [customWorkText, setCustomWorkText] = useState('')

  // -------------------------------------------------------------
  // Column 2: Punishment / Action Required State
  // -------------------------------------------------------------
  const [punishmentScenarioId, setPunishmentScenarioId] = useState<string>('SUBMIT_TOMORROW_MORNING')
  const [callParents, setCallParents] = useState<boolean>(false)
  const [showCallParentsModal, setShowCallParentsModal] = useState<boolean>(false)
  const [meetingTiming, setMeetingTiming] = useState('Tomorrow morning during school hours (8:30 AM to 11:00 AM)')
  const [customPunishmentText, setCustomPunishmentText] = useState('')
  const [strictWarningNoEntry, setStrictWarningNoEntry] = useState(false)

  // -------------------------------------------------------------
  // Template & Dispatch State
  // -------------------------------------------------------------
  const [customMessage, setCustomMessage] = useState('')
  const [isManualEdit, setIsManualEdit] = useState(false)
  const [includeFooter, setIncludeFooter] = useState(true)
  const [showPreview, setShowPreview] = useState(true)
  const [isSending, setIsSending] = useState(false)

  // Auto-generate template when Column 1 or Column 2 changes (unless manually edited)
  useEffect(() => {
    if (!isManualEdit) {
      const generated = buildDynamicNoticeTemplate({
        workScenarioId,
        subject,
        chapter,
        repetitionValue,
        customWorkText,
        punishmentScenarioId,
        meetingTiming,
        customPunishmentText,
        strictWarningNoEntry,
        callParents
      })
      setCustomMessage(generated)
    }
  }, [
    workScenarioId,
    subject,
    chapter,
    repetitionValue,
    customWorkText,
    punishmentScenarioId,
    meetingTiming,
    customPunishmentText,
    strictWarningNoEntry,
    callParents,
    isManualEdit
  ])

  // Fetch students when class changes
  useEffect(() => {
    if (!selectedClassId) {
      setStudents([])
      setSelectedStudentIds(new Set())
      return
    }

    async function fetchStudents() {
      setIsLoadingStudents(true)
      try {
        const res = await getStudentsByClassId(selectedClassId)
        if (res.success && res.students) {
          setStudents(res.students)
          setSelectedStudentIds(new Set())
        } else {
          toast.error(res.error || 'Failed to load students')
          setStudents([])
        }
      } catch (e: any) {
        toast.error('Error loading students: ' + e.message)
        setStudents([])
      } finally {
        setIsLoadingStudents(false)
      }
    }

    fetchStudents()
  }, [selectedClassId])

  const selectedClass = useMemo(() => {
    return classes.find(c => c.id === selectedClassId)
  }, [classes, selectedClassId])

  // Filter and sort students by roll number
  const filteredStudents = useMemo(() => {
    return [...students]
      .filter(s => 
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        (s.rollNumber && s.rollNumber.toLowerCase().includes(search.toLowerCase())) ||
        (s.fatherName && s.fatherName.toLowerCase().includes(search.toLowerCase()))
      )
      .sort((a, b) => compareRollNumbers(a.rollNumber, b.rollNumber, a.name, b.name))
  }, [students, search])

  function toggleStudent(studentId: string) {
    setSelectedStudentIds(prev => {
      const next = new Set(prev)
      if (next.has(studentId)) next.delete(studentId)
      else next.add(studentId)
      return next
    })
  }

  function selectAll() {
    if (selectedStudentIds.size === filteredStudents.length && filteredStudents.length > 0) {
      setSelectedStudentIds(new Set())
    } else {
      setSelectedStudentIds(new Set(filteredStudents.map(s => s.id)))
    }
  }

  function handleReSyncTemplate() {
    const generated = buildDynamicNoticeTemplate({
      workScenarioId,
      subject,
      chapter,
      repetitionValue,
      customWorkText,
      punishmentScenarioId,
      meetingTiming,
      customPunishmentText,
      strictWarningNoEntry,
      callParents
    })
    setCustomMessage(generated)
    setIsManualEdit(false)
    toast.success('Template re-synced from Columns 1 & 2!')
  }

  function insertVariable(varKey: string) {
    const placeholder = `{${varKey}}`
    setCustomMessage(prev => {
      const endsWithSpaceOrBreak = prev.endsWith(' ') || prev.endsWith('\n') || prev === ''
      return prev + (endsWithSpaceOrBreak ? '' : ' ') + placeholder
    })
    setIsManualEdit(true)
    toast.info(`Inserted ${placeholder}`)
  }

  // Quick Preset Handlers
  function applyPreset(type: 'chapter_3x_parents' | 'homework_2x_tomorrow' | 'copy_no_entry' | 'misbehavior_call' | 'test_failed_retest' | 'test_task_incomplete' | 'test_task_not_started') {
    setIsManualEdit(false)
    switch (type) {
      case 'test_task_incomplete':
        setWorkScenarioId('TEST_TASK_INCOMPLETE')
        setSubject('Math')
        setChapter('Chapter 3 & 4')
        setRepetitionValue('3')
        setPunishmentScenarioId('SUBMIT_TOMORROW_MORNING')
        setStrictWarningNoEntry(true)
        toast.info('Applied preset: Test Revision Task Incomplete (Left Unfinished)')
        break
      case 'test_task_not_started':
        setWorkScenarioId('TEST_TASK_NOT_STARTED')
        setSubject('Math')
        setChapter('Chapter 3 & 4')
        setRepetitionValue('3')
        setPunishmentScenarioId('PARENTS_CALL_SCHOOL')
        setMeetingTiming('Tomorrow morning during school hours')
        setStrictWarningNoEntry(true)
        toast.info('Applied preset: Test Revision Task Not Even Started (Blank Copy)')
        break
      case 'chapter_3x_parents':
        setWorkScenarioId('CHAPTER_HOMEWORK')
        setSubject('Math')
        setChapter('Chapter 3')
        setRepetitionValue('3')
        setPunishmentScenarioId('PARENTS_CALL_AND_WORK')
        setMeetingTiming('Tomorrow morning during school hours (8:30 AM to 11:00 AM)')
        setStrictWarningNoEntry(true)
        toast.info('Applied preset: Chapter Incomplete (Write 3x + Parents Come)')
        break
      case 'homework_2x_tomorrow':
        setWorkScenarioId('CHAPTER_HOMEWORK')
        setSubject('English')
        setChapter('Unit 4 Homework')
        setRepetitionValue('2')
        setPunishmentScenarioId('SUBMIT_TOMORROW_MORNING')
        setStrictWarningNoEntry(true)
        toast.info('Applied preset: Homework (Write 2x + Submit Tomorrow Morning)')
        break
      case 'copy_no_entry':
        setWorkScenarioId('NOTEBOOK_NOT_BROUGHT')
        setSubject('Science')
        setChapter('Notebook')
        setRepetitionValue('1')
        setPunishmentScenarioId('NO_CLASS_ENTRY_WORK')
        setStrictWarningNoEntry(true)
        toast.info('Applied preset: Copy Missing (No Class Entry Without Work)')
        break
      case 'misbehavior_call':
        setWorkScenarioId('MISBEHAVIOR')
        setSubject('General')
        setChapter('Classroom Discipline')
        setRepetitionValue('none')
        setPunishmentScenarioId('PARENTS_CALL_SCHOOL')
        setMeetingTiming('Tomorrow morning at 8:30 AM sharp')
        setStrictWarningNoEntry(true)
        toast.info('Applied preset: Misbehavior (Parents Called to School)')
        break
      case 'test_failed_retest':
        setWorkScenarioId('TEST_POOR_MARKS')
        setSubject('Math')
        setChapter('Chapter Test')
        setRepetitionValue('learn_write_1')
        setPunishmentScenarioId('PARENTS_CALL_AND_WORK')
        setMeetingTiming('Tomorrow morning during break time (11:00 AM)')
        setStrictWarningNoEntry(false)
        toast.info('Applied preset: Test Failed (Learn & Re-test + Parents Meeting)')
        break
    }
  }

  // Sample preview calculation
  const sampleRendered = useMemo(() => {
    const firstSelected = students.find(s => selectedStudentIds.has(s.id)) || students[0]
    const sampleStudentName = firstSelected ? firstSelected.name : 'Muhammad Ali'
    const sampleUrduName = firstSelected ? (firstSelected.urduName || firstSelected.name) : 'محمد علی'
    const className = selectedClass?.name || 'Class 10'
    const today = new Date().toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })

    const activeFooterName = isSchoolAdmin
      ? (senderMode === 'school' ? schoolDisplayName : personalSenderName)
      : personalSenderName

    const replaced = formatNoticeTemplate(customMessage, {
      studentName: sampleStudentName,
      studentUrduName: sampleUrduName,
      className,
      schoolName: activeFooterName,
      date: today
    })

    return includeFooter ? `${replaced}\n\n${activeFooterName}` : replaced
  }, [customMessage, selectedStudentIds, students, selectedClass, includeFooter, isSchoolAdmin, senderMode, personalSenderName, schoolDisplayName])

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()

    if (!selectedClassId) {
      toast.error('Please select a class.')
      return
    }

    if (selectedStudentIds.size === 0) {
      toast.error('Please select at least one student.')
      return
    }

    if (!customMessage.trim()) {
      toast.error('Message template cannot be empty.')
      return
    }

    setIsSending(true)
    try {
      const res = await sendParentNoticeAction({
        classId: selectedClassId,
        studentIds: Array.from(selectedStudentIds),
        reasonId: workScenarioId,
        customMessage: customMessage.trim(),
        includeFooter,
        senderMode
      })

      if (res.success) {
        toast.success(res.message)
        setSelectedStudentIds(new Set())
      } else {
        toast.error(res.error)
      }
    } catch (e: any) {
      toast.error(e?.message || 'Failed to dispatch notices.')
    } finally {
      setIsSending(false)
    }
  }

  return (
    <Card className="w-full max-w-6xl bg-card border-border shadow-2xl backdrop-blur-2xl overflow-hidden rounded-3xl relative animate-in fade-in slide-in-from-bottom-8 duration-700">
      <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-rose-500 via-amber-500 to-indigo-500" />
      
      <CardHeader className="pb-4 pt-8 px-6 sm:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-rose-500/10 rounded-2xl border border-rose-500/20 text-rose-500 shadow-sm">
              <BellRing className="w-6 h-6" />
            </div>
            <div>
              <CardTitle className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                Parent Notice & Disciplinary Dispatcher
                <Badge variant="outline" className="text-xs bg-rose-500/10 text-rose-600 border-rose-500/30 font-medium">
                  Two-Column Builder
                </Badge>
              </CardTitle>
              <CardDescription className="text-muted-foreground text-sm mt-1">
                Configure <strong>Work Not Done</strong> (e.g. Chapter to write 3 times) and <strong>Required Action</strong> (e.g. Parents must come to school), select students, and review the live WhatsApp message before sending.
              </CardDescription>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-6 sm:px-8 pb-8">
        <form onSubmit={handleSend} className="space-y-8">
          
          {/* Step 1: Select Class */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold">1</span>
              <label className="text-sm font-bold uppercase tracking-wider text-foreground">
                Select Class <span className="text-red-500">*</span>
              </label>
            </div>
            <select
              required
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full sm:w-80 h-11 px-3 py-2 rounded-xl border border-input bg-background text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring shadow-sm"
            >
              <option value="">Choose a class...</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Quick Preset Shortcuts */}
          <div className="space-y-2 p-3.5 bg-muted/40 rounded-2xl border border-border/80">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Quick One-Click Notice Presets:
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyPreset('test_task_incomplete')}
                className="px-3 py-1.5 text-xs rounded-xl bg-card border border-amber-500/40 hover:border-amber-500 hover:bg-amber-500/10 text-foreground transition-all flex items-center gap-1.5 font-medium shadow-xs"
              >
                <span>⚠️ Test Task Incomplete (ٹیسٹ کا کام ادھورا چھوڑا)</span>
              </button>
              <button
                type="button"
                onClick={() => applyPreset('test_task_not_started')}
                className="px-3 py-1.5 text-xs rounded-xl bg-card border border-rose-500/40 hover:border-rose-500 hover:bg-rose-500/10 text-foreground transition-all flex items-center gap-1.5 font-medium shadow-xs"
              >
                <span>🚨 Test Task Not Started (کام شروع ہی نہیں کیا)</span>
              </button>
              <button
                type="button"
                onClick={() => applyPreset('chapter_3x_parents')}
                className="px-3 py-1.5 text-xs rounded-xl bg-card border border-border hover:border-amber-500/50 hover:bg-amber-500/10 text-foreground transition-all flex items-center gap-1.5 font-medium shadow-xs"
              >
                <span>📖 Chapter Incomplete (Write 3x + Parents Come)</span>
              </button>
              <button
                type="button"
                onClick={() => applyPreset('homework_2x_tomorrow')}
                className="px-3 py-1.5 text-xs rounded-xl bg-card border border-border hover:border-orange-500/50 hover:bg-orange-500/10 text-foreground transition-all flex items-center gap-1.5 font-medium shadow-xs"
              >
                <span>✍️ Homework (Write 2x + Submit Tomorrow)</span>
              </button>
              <button
                type="button"
                onClick={() => applyPreset('copy_no_entry')}
                className="px-3 py-1.5 text-xs rounded-xl bg-card border border-border hover:border-rose-500/50 hover:bg-rose-500/10 text-foreground transition-all flex items-center gap-1.5 font-medium shadow-xs"
              >
                <span>🚫 Copy Missing (No Class Entry)</span>
              </button>
              <button
                type="button"
                onClick={() => applyPreset('misbehavior_call')}
                className="px-3 py-1.5 text-xs rounded-xl bg-card border border-border hover:border-red-500/50 hover:bg-red-500/10 text-foreground transition-all flex items-center gap-1.5 font-medium shadow-xs"
              >
                <span>🚨 Misbehavior (Parents Called to School)</span>
              </button>
              <button
                type="button"
                onClick={() => applyPreset('test_failed_retest')}
                className="px-3 py-1.5 text-xs rounded-xl bg-card border border-border hover:border-indigo-500/50 hover:bg-indigo-500/10 text-foreground transition-all flex items-center gap-1.5 font-medium shadow-xs"
              >
                <span>📊 Test Failed (Learn & Re-test + Meeting)</span>
              </button>
            </div>
          </div>

          {/* Step 2: Two-Column Builder (Column 1: Work Not Done | Column 2: Required Action) */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold">2</span>
                <label className="text-sm font-bold uppercase tracking-wider text-foreground">
                  Two-Column Setup: Work Not Done & Required Action
                </label>
              </div>
              {isManualEdit && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleReSyncTemplate}
                  className="h-8 text-xs text-amber-600 border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 rounded-xl"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1" />
                  Re-generate from Columns
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* ========================================================= */}
              {/* COLUMN 1: Work Not Done / Violation (کیا کام نہیں ہوا؟)    */}
              {/* ========================================================= */}
              <div className="p-5 rounded-2xl border border-amber-500/30 bg-amber-500/5 space-y-4 relative shadow-sm">
                <div className="flex items-center justify-between border-b border-amber-500/20 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-600">
                      <BookOpen className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-foreground">
                        Column 1: Work Not Done / Deficiency
                      </h3>
                      <p className="text-xs text-muted-foreground" dir="rtl">
                        کیا کام نہیں ہوا؟ (وجہ اور سبق)
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[11px] bg-amber-500/15 text-amber-700 border-amber-500/40">
                    Deficiency
                  </Badge>
                </div>

                {/* Work Scenario Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Work Scenario / Category</span>
                    <span className="text-[11px] text-muted-foreground" dir="rtl">کام کی نوعیت</span>
                  </label>
                  <select
                    value={workScenarioId}
                    onChange={(e) => {
                      const id = e.target.value
                      setWorkScenarioId(id)
                      const preset = WORK_SCENARIOS.find(w => w.id === id)
                      if (preset) {
                        if (preset.defaultSubject) setSubject(preset.defaultSubject)
                        if (preset.defaultChapter) setChapter(preset.defaultChapter)
                        if (preset.defaultRepetition) setRepetitionValue(preset.defaultRepetition)
                      }
                      setIsManualEdit(false)
                    }}
                    className="w-full h-10 px-3 py-1.5 rounded-xl border border-input bg-background text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {WORK_SCENARIOS.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.urduTitle})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Subject Selector & Quick Pills */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Subject (مضمون)</span>
                    <span className="text-[11px] text-muted-foreground">e.g. Math, English</span>
                  </label>
                  <Input
                    placeholder="Enter subject (e.g. Mathematics, English)..."
                    value={subject}
                    onChange={(e) => {
                      setSubject(e.target.value)
                      setIsManualEdit(false)
                    }}
                    className="h-9 text-xs bg-background"
                  />
                  <div className="flex flex-wrap gap-1 pt-1">
                    {COMMON_SUBJECTS.map(subj => (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => {
                          setSubject(subj)
                          setIsManualEdit(false)
                        }}
                        className={`px-2 py-0.5 rounded-md text-[11px] transition-colors border ${
                          subject.toLowerCase() === subj.toLowerCase()
                            ? 'bg-amber-500 text-white border-amber-600 font-bold'
                            : 'bg-card text-muted-foreground border-border hover:bg-muted'
                        }`}
                      >
                        {subj}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Chapter / Topic / Exercise */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Chapter / Topic / Task (سبق یا ٹاپک)</span>
                    <span className="text-[11px] text-muted-foreground">e.g. Chapter 4, Exercise 4.2</span>
                  </label>
                  <Input
                    placeholder="e.g. Chapter 4, Exercise 4.2, Unit 2 Words/Meanings..."
                    value={chapter}
                    onChange={(e) => {
                      setChapter(e.target.value)
                      setIsManualEdit(false)
                    }}
                    className="h-9 text-xs bg-background font-medium"
                  />
                </div>

                {/* Repetition Dropdown (How many times to write/learn) */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Writing / Learning Task (کتنی بار لکھنا ہے؟)</span>
                    <span className="text-[11px] text-amber-600 font-bold">Repetition Dropdown</span>
                  </label>
                  <select
                    value={repetitionValue}
                    onChange={(e) => {
                      setRepetitionValue(e.target.value)
                      setIsManualEdit(false)
                    }}
                    className="w-full h-10 px-3 py-1.5 rounded-xl border border-input bg-background text-sm font-semibold text-amber-700 dark:text-amber-400 focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {REPETITION_OPTIONS.map(r => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Optional Custom Work Description */}
                {workScenarioId === 'CUSTOM_WORK' && (
                  <div className="space-y-1.5 pt-1">
                    <label className="text-xs font-semibold text-foreground">
                      Custom Work Details (اپنی مرضی کی تفصیل)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Describe what work was not done..."
                      value={customWorkText}
                      onChange={(e) => {
                        setCustomWorkText(e.target.value)
                        setIsManualEdit(false)
                      }}
                      className="w-full p-2.5 rounded-xl border border-input bg-background text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                )}
              </div>

              {/* ========================================================= */}
              {/* COLUMN 2: Required Action / Consequence (مطلوبہ کارروائی) */}
              {/* ========================================================= */}
              <div className="p-5 rounded-2xl border border-rose-500/30 bg-rose-500/5 space-y-4 relative shadow-sm">
                <div className="flex items-center justify-between border-b border-rose-500/20 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-rose-500/20 text-rose-600">
                      <ShieldAlert className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-foreground">
                        Column 2: Action & Consequence
                      </h3>
                      <p className="text-xs text-muted-foreground" dir="rtl">
                        مطلوبہ کارروائی اور ہدایت (والدین کی طلبی / پابندی)
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[11px] bg-rose-500/15 text-rose-700 border-rose-500/40">
                    Action
                  </Badge>
                </div>

                {/* Crucial Toggle: Ask Parents to Come to School & Meet Me */}
                <div className="p-3.5 rounded-2xl border border-rose-500/30 bg-rose-500/5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                        <span className="text-xs font-bold text-foreground">
                          Ask Parents to Come to School & Meet Me
                        </span>
                        {callParents ? (
                          <Badge className="text-[10px] px-1.5 py-0 bg-rose-600 text-white font-bold">
                            YES (بلائیں)
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-muted text-muted-foreground border-border">
                            OFF (نہیں)
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground font-urdu" dir="rtl">
                        والدین کو سکول آ کر ملاقات کرنے کا نوٹس بھیجیں
                      </p>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={callParents}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setShowCallParentsModal(true)
                          } else {
                            setCallParents(false)
                            setIsManualEdit(false)
                            toast.info('Parent meeting request turned off')
                          }
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-6 bg-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-600"></div>
                    </label>
                  </div>

                  {!callParents ? (
                    <p className="text-[11px] text-muted-foreground pt-1 border-t border-rose-500/15">
                      🔒 <strong>OFF by default:</strong> Messages will <u>never</u> ask parents to visit school unless this toggle is explicitly turned ON.
                    </p>
                  ) : (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium pt-1 border-t border-rose-500/15">
                      ⚠️ <strong>ACTIVE:</strong> The message will ask parents to physically come to school and meet you.
                    </p>
                  )}
                </div>

                {/* Punishment Scenario Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Action / Consequence Type</span>
                    <span className="text-[11px] text-muted-foreground" dir="rtl">کارروائی کی نوعیت</span>
                  </label>
                  <select
                    value={punishmentScenarioId}
                    onChange={(e) => {
                      const id = e.target.value
                      setPunishmentScenarioId(id)
                      const preset = PUNISHMENT_SCENARIOS.find(p => p.id === id)
                      if (preset?.defaultMeetingTiming !== undefined) {
                        setMeetingTiming(preset.defaultMeetingTiming)
                      }
                      if (preset?.strictWarning !== undefined) {
                        setStrictWarningNoEntry(preset.strictWarning)
                      }
                      setIsManualEdit(false)
                    }}
                    className="w-full h-10 px-3 py-1.5 rounded-xl border border-input bg-background text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {PUNISHMENT_SCENARIOS.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Meeting Timing / When parents should come (Only shown when callParents is ON) */}
                {callParents && (
                  <div className="space-y-1.5 p-3 rounded-2xl bg-muted/40 border border-border animate-in fade-in duration-200">
                    <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>Meeting Timing (ملاقات کا وقت)</span>
                      <span className="text-[11px] text-muted-foreground">Select or type</span>
                    </label>
                    <select
                      value={meetingTiming}
                      onChange={(e) => {
                        setMeetingTiming(e.target.value)
                        setIsManualEdit(false)
                      }}
                      className="w-full h-10 px-3 py-1.5 rounded-xl border border-input bg-background text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring mb-1.5"
                    >
                      {MEETING_TIME_PRESETS.map((timing, idx) => (
                        <option key={idx} value={timing}>{timing}</option>
                      ))}
                    </select>
                    <Input
                      placeholder="Custom meeting timing or deadline..."
                      value={meetingTiming}
                      onChange={(e) => {
                        setMeetingTiming(e.target.value)
                        setIsManualEdit(false)
                      }}
                      className="h-9 text-xs bg-background"
                    />
                  </div>
                )}

                {/* Strict Warning Checkbox */}
                <div className="p-3 rounded-xl bg-card border border-rose-500/20 space-y-2">
                  <label className="flex items-start gap-2.5 text-xs text-foreground font-medium cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={strictWarningNoEntry}
                      onChange={(e) => {
                        setStrictWarningNoEntry(e.target.checked)
                        setIsManualEdit(false)
                      }}
                      className="w-4 h-4 mt-0.5 accent-rose-600 rounded cursor-pointer"
                    />
                    <div>
                      <span className="font-bold text-rose-600 dark:text-rose-400 block">
                        Strict Clause: Disallow Class Entry If Not Complied With
                      </span>
                      <span className="text-[11px] text-muted-foreground block mt-0.5">
                        Appends: <em>&quot;Bache ko class mein baithne ki ijazat nahi di jaye gi&quot;</em> (بچے کو کلاس میں بیٹھنے کی اجازت نہیں ہوگی).
                      </span>
                    </div>
                  </label>
                </div>

                {/* Optional Custom Action Description */}
                {punishmentScenarioId === 'CUSTOM_PUNISHMENT' && (
                  <div className="space-y-1.5 pt-1">
                    <label className="text-xs font-semibold text-foreground">
                      Custom Action / Instruction (اپنی مرضی کی کارروائی یا ہدایت)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Specify custom action or instructions..."
                      value={customPunishmentText}
                      onChange={(e) => {
                        setCustomPunishmentText(e.target.value)
                        setIsManualEdit(false)
                      }}
                      className="w-full p-2.5 rounded-xl border border-input bg-background text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* Step 3: Select Students */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold">3</span>
                <label className="text-sm font-bold uppercase tracking-wider text-foreground">
                  Select Students <span className="text-red-500">*</span>
                </label>
                {selectedClass && (
                  <Badge variant="outline" className="text-xs font-medium bg-primary/10 text-primary border-primary/30">
                    {selectedStudentIds.size} of {students.length} selected
                  </Badge>
                )}
              </div>

              {selectedClassId && students.length > 0 && (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={selectAll}
                    className="h-8 text-xs rounded-xl"
                  >
                    {selectedStudentIds.size === filteredStudents.length ? 'Deselect All' : 'Select All'}
                  </Button>
                  <div className="relative w-48 sm:w-56">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <Input 
                      placeholder="Search student or roll no..." 
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="pl-8 h-8 text-xs bg-background"
                    />
                  </div>
                </div>
              )}
            </div>

            {!selectedClassId ? (
              <div className="p-8 text-center rounded-2xl border border-dashed border-border text-sm text-muted-foreground">
                Please select a class above in Step 1 to view the roll-number student list.
              </div>
            ) : isLoadingStudents ? (
              <div className="p-8 text-center rounded-2xl border border-border flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                Loading students...
              </div>
            ) : students.length === 0 ? (
              <div className="p-8 text-center rounded-2xl border border-dashed border-border text-sm text-muted-foreground">
                No students found in this class roster.
              </div>
            ) : (
              <div className="border border-border rounded-2xl overflow-hidden bg-background shadow-xs">
                <div className="max-h-60 overflow-y-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-muted/60 sticky top-0 z-10 backdrop-blur-md">
                      <tr>
                        <th className="px-4 py-2.5 w-10 text-center">
                          <input 
                            type="checkbox" 
                            className="w-4 h-4 cursor-pointer accent-primary"
                            checked={selectedStudentIds.size === filteredStudents.length && filteredStudents.length > 0}
                            onChange={selectAll}
                          />
                        </th>
                        <th className="px-4 py-2.5 font-semibold text-muted-foreground text-xs">Roll No</th>
                        <th className="px-4 py-2.5 font-semibold text-muted-foreground text-xs">Student Name</th>
                        <th className="px-4 py-2.5 font-semibold text-muted-foreground text-xs">Father Name</th>
                        <th className="px-4 py-2.5 font-semibold text-muted-foreground text-xs">Contact Phone</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStudents.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center py-6 text-xs text-muted-foreground">
                            No students match your search query.
                          </td>
                        </tr>
                      ) : (
                        filteredStudents.map(student => {
                          const isChecked = selectedStudentIds.has(student.id)
                          return (
                            <tr 
                              key={student.id} 
                              onClick={() => toggleStudent(student.id)}
                              className={`border-t border-border cursor-pointer transition-colors ${
                                isChecked ? 'bg-primary/10 hover:bg-primary/15' : 'hover:bg-muted/30'
                              }`}
                            >
                              <td className="px-4 py-2.5 text-center" onClick={(e) => e.stopPropagation()}>
                                <input 
                                  type="checkbox" 
                                  className="w-4 h-4 cursor-pointer accent-primary"
                                  checked={isChecked}
                                  onChange={() => toggleStudent(student.id)}
                                />
                              </td>
                              <td className="px-4 py-2.5 font-mono text-xs font-semibold">{student.rollNumber || '-'}</td>
                              <td className="px-4 py-2.5 font-medium text-foreground">{student.name}</td>
                              <td className="px-4 py-2.5 text-xs text-muted-foreground">{student.fatherName || '-'}</td>
                              <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">
                                {student.fatherPhone || (
                                  <span className="text-amber-500 font-sans text-[11px]">No phone on file</span>
                                )}
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Step 4: Review & Edit Generated Template + Live WhatsApp Chat Preview */}
          <div className="space-y-4 pt-4 border-t border-border">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold">4</span>
                <label className="text-sm font-bold uppercase tracking-wider text-foreground">
                  Review & Edit Bilingual Message Template
                </label>
              </div>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
                  <input 
                    type="checkbox"
                    checked={includeFooter}
                    onChange={(e) => setIncludeFooter(e.target.checked)}
                    className="w-3.5 h-3.5 accent-primary cursor-pointer"
                  />
                  Append School Name Footer
                </label>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowPreview(!showPreview)}
                  className="h-8 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Eye className="w-3.5 h-3.5 mr-1" />
                  {showPreview ? 'Hide Preview' : 'Show WhatsApp Preview'}
                </Button>
              </div>
            </div>

            {/* Variable Pills */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-medium flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-primary" />
                  Click to insert placeholder tags into message:
                </span>
                <span className="text-[11px] text-muted-foreground/80">Each parent receives their child&apos;s details</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: 'studentName', label: 'Student Name' },
                  { key: 'studentUrduName', label: 'Urdu Name' },
                  { key: 'className', label: 'Class' },
                  { key: 'date', label: 'Date' },
                  { key: 'schoolName', label: 'School Name' }
                ].map(v => (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => insertVariable(v.key)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono bg-muted/60 hover:bg-primary/15 hover:text-primary hover:border-primary/30 border border-border/80 transition-colors cursor-pointer text-foreground"
                    title={`Inserts {${v.key}}`}
                  >
                    <span>{`{${v.key}}`}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Template Textarea */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-medium">
                  Editable Message Text (Roman Urdu + Nastaliq Urdu):
                </span>
                {isManualEdit && (
                  <span className="text-amber-500 text-[11px] font-semibold">
                    Customized manually
                  </span>
                )}
              </div>
              <textarea
                required
                value={customMessage}
                onChange={(e) => {
                  setCustomMessage(e.target.value)
                  setIsManualEdit(true)
                }}
                rows={8}
                className="w-full p-4 rounded-2xl border border-input bg-background text-sm font-sans focus:outline-none focus:ring-2 focus:ring-ring leading-relaxed"
                placeholder="Message template will generate here based on Columns 1 & 2..."
              />
            </div>

            {/* Live WhatsApp Bubble Preview */}
            {showPreview && (
              <div className="p-4 rounded-2xl border border-border bg-muted/30 space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-semibold flex items-center gap-1.5 text-foreground">
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                    Live WhatsApp Chat Bubble Preview:
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Simulated using sample student ({students.find(s => selectedStudentIds.has(s.id))?.name || 'Muhammad Ali'})
                  </span>
                </div>

                <div className="max-w-xl mx-auto p-4 rounded-2xl bg-[#0b141a] text-[#e9edef] border border-[#222e35] shadow-lg relative font-sans text-sm">
                  <div className="bg-[#005c4b] p-3.5 rounded-xl rounded-tr-none text-white whitespace-pre-wrap leading-relaxed shadow-sm">
                    {sampleRendered}
                    <div className="flex items-center justify-end gap-1 text-[10px] text-white/70 mt-2 select-none">
                      <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      <span>✓✓</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <SenderModeToggle
            isSchoolAdmin={isSchoolAdmin}
            senderMode={senderMode}
            onChange={setSenderMode}
            personalName={personalSenderName}
            schoolName={schoolDisplayName}
          />

          {/* Step 5: Submit Action */}
          <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs text-muted-foreground flex items-center gap-2">
              <Info className="w-4 h-4 text-primary shrink-0" />
              <span>
                Notices will be dispatched to all registered parent numbers under your account&apos;s active WhatsApp session.
              </span>
            </div>

            <Button
              type="submit"
              disabled={isSending || selectedStudentIds.size === 0 || !selectedClassId}
              className="h-11 px-8 rounded-xl font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-600/20 transition-all flex items-center justify-center gap-2"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Queuing Notices...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  {selectedStudentIds.size === 0 
                    ? 'Select Students to Send Notice'
                    : `Queue WhatsApp Notice for ${selectedStudentIds.size} Parent${selectedStudentIds.size === 1 ? '' : 's'}`
                  }
                </>
              )}
            </Button>
          </div>

        </form>
      </CardContent>

      <ConfirmCallParentsModal
        isOpen={showCallParentsModal}
        onConfirm={() => {
          setCallParents(true)
          setShowCallParentsModal(false)
          setIsManualEdit(false)
          toast.success('Parent meeting request enabled')
        }}
        onCancel={() => {
          setShowCallParentsModal(false)
        }}
        title="Are you sure? (والدین کو سکول بلانا چاہتے ہیں؟)"
        description="Are you sure you want to ask parents to come to school and meet you? This will include an in-person meeting instruction in the WhatsApp message sent to parents."
        urduPrompt="کیا آپ واقعی والدین کو سکول بلا کر ملاقات کرنے کا نوٹس بھیجنا چاہتے ہیں؟ اس میسج میں والدین کو سکول آ کر استاد سے ملاقات کرنے کی باقاعدہ ہدایت شامل ہو گی۔"
      />
    </Card>
  )
}
