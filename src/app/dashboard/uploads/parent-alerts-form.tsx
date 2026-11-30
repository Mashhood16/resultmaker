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
  CheckCircle2, 
  AlertCircle, 
  Users, 
  MessageSquare,
  Eye,
  Info
} from 'lucide-react'
import { toast } from 'sonner'
import { Class, Student } from '@prisma/client'
import { NOTICE_REASONS, NoticeReason, formatNoticeTemplate } from '@/lib/notice-reasons'
import { sendParentNoticeAction } from '../notice-actions'
import { getStudentsByClassId } from '../manual-entry-actions'
import { compareRollNumbers } from '@/lib/sort-utils'

interface ParentAlertsFormProps {
  classes: Class[]
  schoolName?: string
}

export function ParentAlertsForm({ classes, schoolName = 'Our School' }: ParentAlertsFormProps) {
  const [selectedClassId, setSelectedClassId] = useState('')
  const [selectedReasonId, setSelectedReasonId] = useState<string>('MISBEHAVIOR')
  const [students, setStudents] = useState<Student[]>([])
  const [isLoadingStudents, setIsLoadingStudents] = useState(false)
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set())
  const [search, setSearch] = useState('')
  
  // Message customization
  const [customMessage, setCustomMessage] = useState('')
  const [includeFooter, setIncludeFooter] = useState(true)
  const [showPreview, setShowPreview] = useState(true)
  const [isSending, setIsSending] = useState(false)

  // Initialize or update template when reason changes
  const activeReason = useMemo(() => {
    return NOTICE_REASONS.find(r => r.id === selectedReasonId) || NOTICE_REASONS[0]
  }, [selectedReasonId])

  useEffect(() => {
    if (activeReason) {
      setCustomMessage(activeReason.defaultTemplate)
    }
  }, [activeReason])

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

  // Filter and sort students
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

  function insertVariable(varKey: string) {
    const placeholder = `{${varKey}}`
    setCustomMessage(prev => {
      const endsWithSpaceOrBreak = prev.endsWith(' ') || prev.endsWith('\n') || prev === ''
      return prev + (endsWithSpaceOrBreak ? '' : ' ') + placeholder
    })
    toast.info(`Inserted ${placeholder}`)
  }

  // Sample preview calculation
  const sampleRendered = useMemo(() => {
    const firstSelected = students.find(s => selectedStudentIds.has(s.id)) || students[0]
    const sampleStudentName = firstSelected ? firstSelected.name : 'Muhammad Ali'
    const sampleUrduName = firstSelected ? (firstSelected.urduName || firstSelected.name) : 'محمد علی'
    const className = selectedClass?.name || 'Class 10'
    const today = new Date().toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })

    const replaced = formatNoticeTemplate(customMessage, {
      studentName: sampleStudentName,
      studentUrduName: sampleUrduName,
      className,
      schoolName,
      date: today
    })

    return includeFooter ? `${replaced}\n\n${schoolName}` : replaced
  }, [customMessage, selectedStudentIds, students, selectedClass, schoolName, includeFooter])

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
        reasonId: selectedReasonId,
        customMessage: customMessage.trim(),
        includeFooter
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
    <Card className="w-full max-w-5xl bg-card border-border shadow-2xl backdrop-blur-2xl overflow-hidden rounded-3xl relative animate-in fade-in slide-in-from-bottom-8 duration-700">
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500" />
      
      <CardHeader className="pb-4 pt-8 px-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-500/10 rounded-xl border border-rose-500/20 text-rose-500">
              <BellRing className="w-6 h-6" />
            </div>
            <div>
              <CardTitle className="text-2xl font-black tracking-tight text-foreground">
                Send Notice to Parents
              </CardTitle>
              <CardDescription className="text-muted-foreground text-sm mt-1">
                Select a notice reason (misbehavior, incomplete work, uniform, etc.), choose specific students, and customize the message before sending.
              </CardDescription>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-8 pb-8">
        <form onSubmit={handleSend} className="space-y-8">
          {/* Step 1: Select Class */}
          <div className="space-y-3">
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
              className="w-full sm:w-80 h-11 px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Choose a class...</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Step 2: Choose Notice Reason */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold">2</span>
              <label className="text-sm font-bold uppercase tracking-wider text-foreground">
                Select Reason / Issue <span className="text-red-500">*</span>
              </label>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {NOTICE_REASONS.map((reason) => {
                const isSelected = selectedReasonId === reason.id
                return (
                  <button
                    key={reason.id}
                    type="button"
                    onClick={() => setSelectedReasonId(reason.id)}
                    className={`p-3.5 rounded-2xl border text-left transition-all relative overflow-hidden flex flex-col justify-between ${
                      isSelected
                        ? 'border-primary bg-primary/10 shadow-sm ring-1 ring-primary/30'
                        : 'border-border bg-card/60 hover:border-border/80 hover:bg-accent/40'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <span className="font-bold text-sm text-foreground leading-snug">
                          {reason.title}
                        </span>
                        {isSelected && (
                          <span className="p-1 rounded-full bg-primary text-primary-foreground shrink-0">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <span className="block text-xs font-semibold text-primary/80 mb-1" dir="rtl">
                        {reason.urduTitle}
                      </span>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {reason.description}
                      </p>
                    </div>
                  </button>
                )
              })}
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
                  <Badge variant="outline" className="text-xs font-medium">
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
                      placeholder="Search student..." 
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
                Please select a class above to view the student list.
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
              <div className="border border-border rounded-2xl overflow-hidden bg-background">
                <div className="max-h-60 overflow-y-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-muted/50 sticky top-0 z-10 backdrop-blur-md">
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
                            No students match your search.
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
                              <td className="px-4 py-2.5 font-mono text-xs">{student.rollNumber || '-'}</td>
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

          {/* Step 4: Message Template Editor & Live Preview */}
          <div className="space-y-4 pt-2 border-t border-border">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold">4</span>
                <label className="text-sm font-bold uppercase tracking-wider text-foreground">
                  Review & Edit Message Template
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
                  {showPreview ? 'Hide Preview' : 'Show Live Preview'}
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
                <span className="text-[11px] text-muted-foreground/80">Each parent receives their child's details</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeReason.suggestedVariables.map(v => (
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
              <textarea
                required
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                rows={6}
                dir="auto"
                className="w-full rounded-2xl bg-background border border-border p-4 text-sm font-sans text-foreground leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all resize-y"
                placeholder="Write your custom notice message here..."
              />
              <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
                <span>Both Roman Urdu and Nastaliq Urdu scripts are fully supported. Line breaks are preserved.</span>
                <span>{customMessage.length} characters</span>
              </div>
            </div>

            {/* Live WhatsApp Bubble Preview */}
            {showPreview && (
              <div className="animate-in fade-in duration-300 pt-1">
                <div className="rounded-2xl bg-[#0b141a] dark:bg-[#111b21] p-4 border border-[#222e35] shadow-inner text-[#e9edef]">
                  <div className="flex items-center justify-between mb-2 pb-2 border-b border-[#222e35] text-xs text-[#8696a0]">
                    <span className="flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#00a884]" />
                      Sample Parent WhatsApp Message Preview:
                    </span>
                    <span>Now</span>
                  </div>
                  <div className="bg-[#202c33] p-3.5 rounded-lg text-sm text-[#e9edef] whitespace-pre-wrap leading-relaxed shadow-sm font-sans">
                    {sampleRendered}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Submit / Queue Action */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border">
            <div className="text-xs text-muted-foreground">
              {selectedStudentIds.size === 0 ? (
                <span className="text-amber-500/90 font-medium">
                  Please select at least one student above to send notices.
                </span>
              ) : (
                <span>
                  Notice will be sent to all contact numbers of <strong>{selectedStudentIds.size}</strong> selected student{selectedStudentIds.size === 1 ? '' : 's'}.
                </span>
              )}
            </div>

            <Button
              type="submit"
              disabled={isSending || !selectedClassId || selectedStudentIds.size === 0 || !customMessage.trim()}
              className="h-11 px-8 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-semibold shadow-lg shadow-rose-600/25 transition-all w-full sm:w-auto"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Queueing Notices...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Queue Notice for {selectedStudentIds.size} Student{selectedStudentIds.size === 1 ? '' : 's'}
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
