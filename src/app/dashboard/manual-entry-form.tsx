'use client'

import { useState, useEffect } from 'react'
import { getStudentsByClassId, uploadManualMarksAction } from './manual-entry-actions'
import { compareRollNumbers } from '@/lib/sort-utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { Edit3, Loader2, Check, Sparkles, Users } from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Class } from '@prisma/client'
import { Checkbox } from '@/components/ui/checkbox'
import { RemedialTaskConfig, CHECK_DAY_OPTIONS } from '@/lib/remedial-task'
import { ConfirmCallParentsModal } from '@/components/confirm-call-parents-modal'
import { SenderModeToggle, SenderMode } from '@/components/sender-mode-toggle'

export function ManualEntryForm({
  classes,
  isSchoolAdmin = false,
  personalSenderName = 'Teacher',
  schoolDisplayName = 'School',
}: {
  classes: Class[]
  isSchoolAdmin?: boolean
  personalSenderName?: string
  schoolDisplayName?: string
}) {
  const [selectedClassId, setSelectedClassId] = useState('')
  const [students, setStudents] = useState<any[]>([])
  const [isLoadingStudents, setIsLoadingStudents] = useState(false)
  const [senderMode, setSenderMode] = useState<SenderMode>('personal')
  
  const [subjectName, setSubjectName] = useState('')
  const [testName, setTestName] = useState('')
  const [testDate, setTestDate] = useState('')
  const [totalMarks, setTotalMarks] = useState<number>(100)
  const [useGroupTotals, setUseGroupTotals] = useState(false)
  const [groupATotalMarks, setGroupATotalMarks] = useState<number>(100)
  const [groupBTotalMarks, setGroupBTotalMarks] = useState<number>(50)
  const [groupCTotalMarks, setGroupCTotalMarks] = useState<number | ''>('')
  
  // Low marks remedial task state
  const [enableRemedialTask, setEnableRemedialTask] = useState(false)
  const [remedialThreshold, setRemedialThreshold] = useState<number | ''>(40)
  const [groupAThreshold, setGroupAThreshold] = useState<number | ''>(40)
  const [groupBThreshold, setGroupBThreshold] = useState<number | ''>(20)
  const [groupCThreshold, setGroupCThreshold] = useState<number | ''>('')
  const [remedialSyllabusScope, setRemedialSyllabusScope] = useState<'full' | 'half' | 'custom'>('full')
  const [remedialCustomChapters, setRemedialCustomChapters] = useState('')
  const [remedialRepetitions, setRemedialRepetitions] = useState<'1' | '2' | '3' | '4' | '5'>('3')
  const [remedialCheckDay, setRemedialCheckDay] = useState('tomorrow')
  const [remedialCallParents, setRemedialCallParents] = useState(false)
  const [showCallParentsModal, setShowCallParentsModal] = useState(false)
  
  const [marksData, setMarksData] = useState<Record<string, { marksObtained: number | '', isAbsent: boolean }>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!selectedClassId) {
      setStudents([])
      setMarksData({})
      return
    }

    async function loadStudents() {
      setIsLoadingStudents(true)
      const res = await getStudentsByClassId(selectedClassId)
      if (res.success && res.students) {
        const sorted = [...res.students].sort((a, b) => compareRollNumbers(a.rollNumber, b.rollNumber, a.name, b.name))
        setStudents(sorted)
        const initialData: Record<string, { marksObtained: number | '', isAbsent: boolean }> = {}
        sorted.forEach(s => {
          initialData[s.id] = { marksObtained: '', isAbsent: false }
        })
        setMarksData(initialData)
      } else {
        toast.error(res.error || 'Failed to load students')
      }
      setIsLoadingStudents(false)
    }

    loadStudents()
  }, [selectedClassId])

  const handleMarkChange = (studentId: string, value: string) => {
    setMarksData(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        marksObtained: value === '' ? '' : Number(value)
      }
    }))
  }

  const handleAbsentChange = (studentId: string, checked: boolean) => {
    setMarksData(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        isAbsent: checked,
        marksObtained: checked ? 0 : prev[studentId].marksObtained // Reset marks if absent
      }
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedClassId || !subjectName || !testName || !testDate || !totalMarks) {
      toast.error('Please fill in all test details.')
      return
    }

    // Validate that all students have either a mark or are absent
    const missingData = students.some(s => !marksData[s.id].isAbsent && marksData[s.id].marksObtained === '')
    if (missingData) {
      toast.error('Please enter marks for all students or mark them as absent.')
      return
    }

    const formattedStudents = students.map(s => ({
      id: s.id,
      marksObtained: marksData[s.id].marksObtained as number || 0,
      isAbsent: marksData[s.id].isAbsent
    }))

    setIsSubmitting(true)
    const res = await uploadManualMarksAction({
      classId: selectedClassId,
      subjectName,
      testName,
      testDate,
      totalMarks,
      useGroupTotals,
      groupATotalMarks,
      groupBTotalMarks,
      groupCTotalMarks: groupCTotalMarks === '' ? undefined : Number(groupCTotalMarks),
      senderMode,
      students: formattedStudents,
      remedialConfig: {
        enabled: enableRemedialTask,
        thresholdMarks: Number(remedialThreshold) || 0,
        groupAThreshold: useGroupTotals && groupAThreshold !== '' ? Number(groupAThreshold) : undefined,
        groupBThreshold: useGroupTotals && groupBThreshold !== '' ? Number(groupBThreshold) : undefined,
        groupCThreshold: useGroupTotals && groupCThreshold !== '' ? Number(groupCThreshold) : undefined,
        syllabusScope: remedialSyllabusScope,
        customChapters: remedialCustomChapters,
        repetitions: remedialRepetitions,
        checkDay: remedialCheckDay,
        callParents: remedialCallParents
      }
    })

    if (res.success) {
      toast.success(res.message)
      // Reset form
      setSubjectName('')
      setTestName('')
      setTestDate('')
      setSelectedClassId('')
    } else {
      toast.error(res.error)
    }
    setIsSubmitting(false)
  }

  return (
    <div className="relative w-full max-w-4xl animate-in fade-in slide-in-from-bottom-8 duration-700">
      <div className="absolute -inset-4 bg-gradient-to-tr from-purple-600/20 via-pink-500/20 to-transparent blur-3xl rounded-[3rem] -z-10" />
      
      <Card className="w-full bg-card border-border shadow-2xl backdrop-blur-2xl overflow-hidden rounded-3xl relative">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-purple-500 via-pink-400 to-rose-400" />
        
        <CardHeader className="pb-4 pt-8 px-8">
          <CardTitle className="flex items-center gap-3 text-2xl font-black tracking-tight text-foreground">
            <div className="p-2 bg-purple-500/10 rounded-lg border border-purple-500/20">
              <Edit3 className="w-6 h-6 text-purple-400 drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]"/> 
            </div>
            Manual Entry
          </CardTitle>
          <CardDescription className="text-muted-foreground text-sm mt-2">
            Enter test marks manually for each student without uploading a spreadsheet.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-8 pb-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-accent/20 p-6 rounded-2xl border border-border">
              <div className="space-y-2">
                <Label htmlFor="classSelect" className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">Class</Label>
                <select
                  id="classSelect"
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="w-full bg-background border border-border text-foreground rounded-xl h-12 px-4 shadow-inner focus:ring-2 focus:ring-purple-500/50 outline-none appearance-none"
                  required
                >
                  <option value="" disabled>Select Class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="subjectName" className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">Subject Name</Label>
                <Input id="subjectName" value={subjectName} onChange={e => setSubjectName(e.target.value)} placeholder="e.g. Mathematics" required className="bg-background border-border text-foreground focus-visible:ring-purple-500/50 transition-all rounded-xl h-12 px-4 shadow-inner" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="totalMarks" className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">Total Marks</Label>
                <Input id="totalMarks" type="number" min="1" value={totalMarks} onChange={e => setTotalMarks(Number(e.target.value))} required className="bg-background border-border text-foreground focus-visible:ring-purple-500/50 transition-all rounded-xl h-12 px-4 shadow-inner" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="testName" className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">Test Name</Label>
                <Input id="testName" value={testName} onChange={e => setTestName(e.target.value)} placeholder="e.g. Week 1, Midterms" required className="bg-background border-border text-foreground focus-visible:ring-purple-500/50 transition-all rounded-xl h-12 px-4 shadow-inner" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="testDate" className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">Test Date</Label>
                <Input id="testDate" type="date" value={testDate} onChange={e => setTestDate(e.target.value)} required className="bg-background border-border text-foreground focus-visible:ring-purple-500/50 transition-all rounded-xl h-12 px-4 shadow-inner" />
              </div>
              <div className="md:col-span-3 pt-2 border-t border-border/60 space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={useGroupTotals}
                    onChange={(e) => setUseGroupTotals(e.target.checked)}
                    className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                  />
                  <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Different Total Marks for Groups (A / B / C)
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    (Unassigned students use Default Total Marks above)
                  </span>
                </label>
                {useGroupTotals && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                    <div className="space-y-1.5">
                      <Label htmlFor="manualGroupATotal" className="text-xs font-bold text-emerald-500 uppercase tracking-wider">
                        Group A Total Marks
                      </Label>
                      <Input
                        id="manualGroupATotal"
                        type="number"
                        min="1"
                        value={groupATotalMarks}
                        onChange={(e) => setGroupATotalMarks(Number(e.target.value))}
                        required={useGroupTotals}
                        className="bg-background border-emerald-500/40 text-foreground rounded-xl h-10 px-3"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="manualGroupBTotal" className="text-xs font-bold text-amber-500 uppercase tracking-wider">
                        Group B Total Marks
                      </Label>
                      <Input
                        id="manualGroupBTotal"
                        type="number"
                        min="1"
                        value={groupBTotalMarks}
                        onChange={(e) => setGroupBTotalMarks(Number(e.target.value))}
                        required={useGroupTotals}
                        className="bg-background border-amber-500/40 text-foreground rounded-xl h-10 px-3"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="manualGroupCTotal" className="text-xs font-bold text-sky-500 uppercase tracking-wider">
                        Group C Total (Optional)
                      </Label>
                      <Input
                        id="manualGroupCTotal"
                        type="number"
                        min="1"
                        value={groupCTotalMarks}
                        onChange={(e) => setGroupCTotalMarks(e.target.value === '' ? '' : Number(e.target.value))}
                        placeholder="Optional"
                        className="bg-background border-sky-500/40 text-foreground rounded-xl h-10 px-3"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <SenderModeToggle
              isSchoolAdmin={isSchoolAdmin}
              senderMode={senderMode}
              onChange={setSenderMode}
              personalName={personalSenderName}
              schoolName={schoolDisplayName}
            />

            {/* Low Marks Remedial / Revision Task Section */}
            <div className="p-5 rounded-2xl border border-amber-500/30 bg-amber-500/5 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  <div>
                    <span className="text-sm font-bold uppercase tracking-wider text-foreground block">
                      Low Marks Remedial Task (اصلاحی ٹاسک / اضافی مشق)
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Automatically append homework / revision task to WhatsApp results for students scoring below cutoff marks.
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer select-none">
                  <input 
                    type="checkbox"
                    checked={enableRemedialTask}
                    onChange={(e) => setEnableRemedialTask(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                </label>
              </div>

              {enableRemedialTask && (
                <div className="space-y-4 pt-3 border-t border-amber-500/20 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Threshold */}
                    <div className="space-y-1.5">
                      <Label htmlFor="manualRemedialThreshold" className="text-xs font-semibold text-foreground flex items-center justify-between">
                        <span>Apply for Marks Below (&lt;):</span>
                        <span className="text-[11px] text-muted-foreground">Cutoff marks</span>
                      </Label>
                      <Input 
                        id="manualRemedialThreshold"
                        type="number"
                        min="0"
                        value={remedialThreshold}
                        onChange={(e) => setRemedialThreshold(e.target.value === '' ? '' : Number(e.target.value))}
                        required={enableRemedialTask}
                        placeholder="e.g. 15 or 40"
                        className="h-10 text-xs bg-background"
                      />
                    </div>

                    {/* Chapter Number(s) */}
                    <div className="space-y-1.5 md:col-span-2">
                      <Label htmlFor="manualRemedialCustomChapters" className="text-xs font-semibold text-foreground flex items-center justify-between">
                        <span>Chapter Number(s) to Write (چیپٹر نمبر):</span>
                        <span className="text-[11px] text-muted-foreground">e.g. Chapter 3 or Chapter 1, 2</span>
                      </Label>
                      <Input 
                        id="manualRemedialCustomChapters"
                        value={remedialCustomChapters}
                        onChange={(e) => setRemedialCustomChapters(e.target.value)}
                        required={enableRemedialTask}
                        placeholder="e.g. Chapter 3 or 3, 4"
                        className="h-10 text-xs bg-background"
                      />
                    </div>
                  </div>

                  {useGroupTotals && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-3 rounded-xl border border-amber-500/20 bg-background/50">
                      <div className="space-y-1">
                        <Label htmlFor="manualGroupAThreshold" className="text-xs font-bold text-emerald-500">
                          Group A Cutoff (&lt;)
                        </Label>
                        <Input
                          id="manualGroupAThreshold"
                          type="number"
                          min="0"
                          value={groupAThreshold}
                          onChange={(e) => setGroupAThreshold(e.target.value === '' ? '' : Number(e.target.value))}
                          placeholder="e.g. 40"
                          className="h-9 text-xs bg-background border-emerald-500/40"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="manualGroupBThreshold" className="text-xs font-bold text-amber-500">
                          Group B Cutoff (&lt;)
                        </Label>
                        <Input
                          id="manualGroupBThreshold"
                          type="number"
                          min="0"
                          value={groupBThreshold}
                          onChange={(e) => setGroupBThreshold(e.target.value === '' ? '' : Number(e.target.value))}
                          placeholder="e.g. 20"
                          className="h-9 text-xs bg-background border-amber-500/40"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="manualGroupCThreshold" className="text-xs font-bold text-sky-500">
                          Group C Cutoff (&lt;)
                        </Label>
                        <Input
                          id="manualGroupCThreshold"
                          type="number"
                          min="0"
                          value={groupCThreshold}
                          onChange={(e) => setGroupCThreshold(e.target.value === '' ? '' : Number(e.target.value))}
                          placeholder="Optional"
                          className="h-9 text-xs bg-background border-sky-500/40"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Repetition Dropdown */}
                    <div className="space-y-1.5">
                      <Label htmlFor="manualRemedialRepetitions" className="text-xs font-semibold text-foreground flex items-center justify-between">
                        <span>Writing Task / Repetitions:</span>
                        <span className="text-[11px] text-amber-600 font-bold">1x to 5x Dropdown</span>
                      </Label>
                      <select
                        id="manualRemedialRepetitions"
                        value={remedialRepetitions}
                        onChange={(e) => setRemedialRepetitions(e.target.value as any)}
                        className="w-full h-10 px-3 rounded-xl border border-input bg-background text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <option value="1">1 time (1 بار لکھیں)</option>
                        <option value="2">2 times (2 بار لکھیں)</option>
                        <option value="3">3 times (3 بار لکھیں)</option>
                        <option value="4">4 times (4 بار لکھیں)</option>
                        <option value="5">5 times (5 بار لکھیں)</option>
                      </select>
                    </div>

                    {/* Day of Week Dropdown */}
                    <div className="space-y-1.5">
                      <Label htmlFor="manualRemedialCheckDay" className="text-xs font-semibold text-foreground flex items-center justify-between">
                        <span>Checking Day (کس دن کام چیک ہوگا؟):</span>
                        <span className="text-[11px] text-amber-600 font-bold">Day of Week</span>
                      </Label>
                      <select
                        id="manualRemedialCheckDay"
                        value={remedialCheckDay}
                        onChange={(e) => setRemedialCheckDay(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-input bg-background text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        {CHECK_DAY_OPTIONS.map(day => (
                          <option key={day.value} value={day.value}>{day.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Ask Parents to Visit School Toggle */}
                  <div className="p-3 rounded-xl border border-rose-500/25 bg-rose-500/5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-rose-500" />
                          <span>Ask Parents to Visit School & Meet Me</span>
                        </span>
                        <span className="text-[10px] text-muted-foreground block font-urdu" dir="rtl">
                          والدین کو سکول آ کر ملاقات کی ہدایت بھیجیں
                        </span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer select-none">
                        <input 
                          type="checkbox"
                          checked={remedialCallParents}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setShowCallParentsModal(true)
                            } else {
                              setRemedialCallParents(false)
                              toast.info('Parent meeting request turned off')
                            }
                          }}
                          className="sr-only peer"
                        />
                        <div className="w-8 h-4 bg-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-rose-500"></div>
                      </label>
                    </div>
                    {!remedialCallParents ? (
                      <p className="text-[10px] text-muted-foreground pt-1 border-t border-rose-500/10">
                        🔒 <strong>OFF by default:</strong> Notice will only give revision task without calling parents to school.
                      </p>
                    ) : (
                      <p className="text-[10px] text-rose-500 font-semibold pt-1 border-t border-rose-500/15">
                        ⚠️ <strong>ACTIVE:</strong> Result notice will instruct parents to visit school and meet you.
                      </p>
                    )}
                  </div>

                  <p className="text-[11px] text-amber-600/90 dark:text-amber-400/90 pt-1 border-t border-amber-500/15">
                    ℹ️ Only students with marks &lt; {remedialThreshold || 0} will receive this task in their WhatsApp result notice.
                  </p>
                </div>
              )}
            </div>

            {isLoadingStudents && (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
              </div>
            )}

            {!isLoadingStudents && students.length > 0 && (
              <div className="rounded-xl border border-border overflow-hidden">
                <Table>
                  <TableHeader className="bg-accent/40">
                    <TableRow>
                      <TableHead className="w-[100px] text-muted-foreground font-bold">Roll No.</TableHead>
                      <TableHead className="text-muted-foreground font-bold">Student Name</TableHead>
                      <TableHead className="w-[150px] text-muted-foreground font-bold text-center">Marks Obtained</TableHead>
                      <TableHead className="w-[100px] text-muted-foreground font-bold text-center">Absent</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map((student) => {
                      const studentTotal =
                        useGroupTotals && student.studyGroup === 'A'
                          ? groupATotalMarks
                          : useGroupTotals && student.studyGroup === 'B'
                          ? groupBTotalMarks
                          : useGroupTotals && student.studyGroup === 'C' && groupCTotalMarks !== ''
                          ? Number(groupCTotalMarks)
                          : totalMarks
                      return (
                      <TableRow key={student.id} className="hover:bg-accent/20">
                        <TableCell className="font-mono text-muted-foreground">{student.rollNumber || '-'}</TableCell>
                        <TableCell className="font-medium text-foreground">
                          <div className="flex items-center gap-2">
                            <span>{student.name}</span>
                            {student.studyGroup === 'A' && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                                Group A
                              </span>
                            )}
                            {student.studyGroup === 'B' && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500 border border-amber-500/30">
                                Group B
                              </span>
                            )}
                            {student.studyGroup === 'C' && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-500 border border-sky-500/30">
                                Group C
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <Input
                              type="number"
                              min="0"
                              max={studentTotal}
                              value={marksData[student.id]?.marksObtained ?? ''}
                              onChange={(e) => handleMarkChange(student.id, e.target.value)}
                              disabled={marksData[student.id]?.isAbsent}
                              className="w-full text-center h-9 bg-background focus-visible:ring-purple-500/50 disabled:opacity-50"
                              placeholder="0"
                            />
                            {useGroupTotals && (
                              <span className="text-xs text-muted-foreground font-mono whitespace-nowrap">/{studentTotal}</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center items-center h-full">
                            <Checkbox
                              checked={marksData[student.id]?.isAbsent || false}
                              onCheckedChange={(checked) => handleAbsentChange(student.id, checked as boolean)}
                              className="border-muted-foreground data-[state=checked]:bg-red-500 data-[state=checked]:border-red-500"
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}

            {!isLoadingStudents && students.length === 0 && selectedClassId && (
              <div className="text-center py-12 text-muted-foreground bg-accent/10 rounded-xl border border-dashed border-border">
                No students found in this class. Please upload a student roster first.
              </div>
            )}

            <Button 
              type="submit" 
              disabled={isSubmitting || students.length === 0} 
              className="w-full bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-500 hover:to-pink-400 text-white shadow-lg shadow-purple-500/20 border-0 rounded-xl h-14 text-lg font-bold transition-all duration-300 hover:shadow-purple-500/40 hover:scale-[1.01] disabled:opacity-50 disabled:hover:scale-100"
            >
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Check className="w-5 h-5 mr-2" />}
              {isSubmitting ? 'Saving Results...' : 'Save Manual Results'}
            </Button>
          </form>
        </CardContent>

        <ConfirmCallParentsModal
          isOpen={showCallParentsModal}
          onConfirm={() => {
            setRemedialCallParents(true)
            setShowCallParentsModal(false)
            toast.success('Parent meeting request enabled for low marks')
          }}
          onCancel={() => {
            setShowCallParentsModal(false)
          }}
          title="Are you sure? (والدین کو سکول بلانا چاہتے ہیں؟)"
          description="Are you sure you want to ask parents to visit school and meet you for students scoring below the threshold?"
          urduPrompt="کیا آپ واقعی کم نمبر والے بچوں کے والدین کو سکول آ کر ملاقات کرنے کا میسج بھیجنا چاہتے ہیں؟"
        />
      </Card>
    </div>
  )
}
