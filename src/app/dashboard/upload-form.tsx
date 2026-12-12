'use client'

import { useState } from 'react'
import { uploadMarksAction } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { UploadCloud, FileSpreadsheet, Loader2, Sparkles, BookOpen, Users } from 'lucide-react'
import { useFormStatus } from 'react-dom'
import { DownloadTemplateModal } from '@/components/download-template-modal'
import { CHECK_DAY_OPTIONS } from '@/lib/remedial-task'
import { ConfirmCallParentsModal } from '@/components/confirm-call-parents-modal'
import { SenderModeToggle, SenderMode } from '@/components/sender-mode-toggle'

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" disabled={pending} className="w-full bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 text-foreground shadow-lg shadow-blue-500/20 border-0 rounded-xl h-12 text-md font-bold transition-all duration-300 hover:shadow-blue-500/40 hover:scale-[1.02]">
      {pending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
      {pending ? 'Processing...' : 'Secure Upload'}
    </Button>
  )
}

export function UploadForm({
  classes,
  isSchoolAdmin = false,
  personalSenderName = 'Teacher',
  schoolDisplayName = 'School',
}: {
  classes?: { id: string, name: string }[]
  isSchoolAdmin?: boolean
  personalSenderName?: string
  schoolDisplayName?: string
}) {
  const [file, setFile] = useState<File | null>(null)
  const [classNameInput, setClassNameInput] = useState('')
  const [senderMode, setSenderMode] = useState<SenderMode>('personal')

  // Group-based total marks configuration
  const [useGroupTotals, setUseGroupTotals] = useState(false)
  const [groupATotalMarks, setGroupATotalMarks] = useState<number | ''>(100)
  const [groupBTotalMarks, setGroupBTotalMarks] = useState<number | ''>(50)
  const [groupCTotalMarks, setGroupCTotalMarks] = useState<number | ''>('')

  // Low Marks Remedial / Revision Task configuration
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

  async function action(formData: FormData) {
    if (!file) {
      toast.error('Please select a file to upload.')
      return
    }
    const res = await uploadMarksAction(formData)
    if (res.success) {
      toast.success(res.message)
      setFile(null)
    } else {
      toast.error(res.error)
    }
  }

  return (
    <div className="relative w-full max-w-md animate-in fade-in slide-in-from-bottom-8 duration-700">
      {/* Glowing background behind form */}
      <div className="absolute -inset-4 bg-gradient-to-tr from-blue-600/20 via-indigo-500/20 to-transparent blur-3xl rounded-[3rem] -z-10" />
      
      <Card className="w-full bg-card border-border shadow-2xl backdrop-blur-2xl overflow-hidden rounded-3xl relative">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 via-emerald-400 to-amber-400" />
        
        <CardHeader className="pb-4 pt-8 px-8">
          <CardTitle className="flex items-center gap-3 text-2xl font-black tracking-tight text-foreground">
            <div className="p-2 bg-blue-500/10 rounded-lg border border-blue-500/20">
              <FileSpreadsheet className="w-6 h-6 text-blue-400 drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]"/> 
            </div>
            Import Data
          </CardTitle>
          <CardDescription className="text-muted-foreground text-sm mt-2">
            Upload Excel (.xlsx) or CSV files to instantly update the real-time leaderboards.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-8 pb-8">
          <form action={action} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="className" className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">Class Name</Label>
              <Input 
                id="className" 
                name="className" 
                value={classNameInput}
                onChange={(e) => setClassNameInput(e.target.value)}
                placeholder="e.g. Grade 10" 
                required 
                className="bg-transparent border-border text-foreground focus-visible:ring-blue-500/50 focus-visible:border-blue-500 transition-all rounded-xl h-12 px-4 shadow-inner" 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="subjectName" className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">Subject Name</Label>
              <Input id="subjectName" name="subjectName" placeholder="e.g. Mathematics" required className="bg-transparent border-border text-foreground focus-visible:ring-primary/50 focus-visible:border-primary transition-all rounded-xl h-12 px-4 shadow-inner" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="testName" className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">Test Name</Label>
              <Input id="testName" name="testName" placeholder="e.g. Week 1, Midterms" required className="bg-transparent border-border text-foreground focus-visible:ring-blue-500/50 focus-visible:border-blue-500 transition-all rounded-xl h-12 px-4 shadow-inner" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="testDate" className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">Test Date</Label>
              <Input id="testDate" name="testDate" type="date" required className="bg-transparent border-border text-foreground focus-visible:ring-blue-500/50 focus-visible:border-blue-500 transition-all rounded-xl h-12 px-4 shadow-inner" />
            </div>

            <SenderModeToggle
              isSchoolAdmin={isSchoolAdmin}
              senderMode={senderMode}
              onChange={setSenderMode}
              personalName={personalSenderName}
              schoolName={schoolDisplayName}
            />

            {/* Different Total Marks by Group (Group A / Group B) */}
            <div className="p-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-foreground block">
                    Group A / B / C Total Marks
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Override spreadsheet total marks by student group
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer select-none">
                  <input
                    type="checkbox"
                    name="useGroupTotals"
                    value="true"
                    checked={useGroupTotals}
                    onChange={(e) => setUseGroupTotals(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-500"></div>
                </label>
              </div>
              {useGroupTotals && (
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-indigo-500/20">
                  <div className="space-y-1">
                    <Label htmlFor="groupATotalMarks" className="text-[11px] font-bold text-emerald-500">
                      Group A Total
                    </Label>
                    <Input
                      id="groupATotalMarks"
                      name="groupATotalMarks"
                      type="number"
                      min="1"
                      value={groupATotalMarks}
                      onChange={(e) => setGroupATotalMarks(e.target.value === '' ? '' : Number(e.target.value))}
                      required={useGroupTotals}
                      className="h-9 text-xs bg-background border-emerald-500/40"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="groupBTotalMarks" className="text-[11px] font-bold text-amber-500">
                      Group B Total
                    </Label>
                    <Input
                      id="groupBTotalMarks"
                      name="groupBTotalMarks"
                      type="number"
                      min="1"
                      value={groupBTotalMarks}
                      onChange={(e) => setGroupBTotalMarks(e.target.value === '' ? '' : Number(e.target.value))}
                      required={useGroupTotals}
                      className="h-9 text-xs bg-background border-amber-500/40"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="groupCTotalMarks" className="text-[11px] font-bold text-sky-500">
                      Group C Total
                    </Label>
                    <Input
                      id="groupCTotalMarks"
                      name="groupCTotalMarks"
                      type="number"
                      min="1"
                      value={groupCTotalMarks}
                      onChange={(e) => setGroupCTotalMarks(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="Optional"
                      className="h-9 text-xs bg-background border-sky-500/40"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Low Marks Remedial / Revision Task Section */}
            <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Low Marks Remedial Task (اصلاحی ٹاسک)
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer select-none">
                  <input 
                    type="checkbox"
                    name="enableRemedialTask"
                    value="true"
                    checked={enableRemedialTask}
                    onChange={(e) => setEnableRemedialTask(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
                </label>
              </div>

              {enableRemedialTask && (
                <div className="space-y-3 pt-2 border-t border-amber-500/20 text-xs">
                  {/* Threshold */}
                  <div className="space-y-1">
                    <Label htmlFor="remedialThreshold" className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>Apply for Marks Below (&lt;):</span>
                      <span className="text-[11px] text-muted-foreground">e.g. less than 15 or 40</span>
                    </Label>
                    <Input 
                      id="remedialThreshold"
                      name="remedialThreshold"
                      type="number"
                      min="0"
                      value={remedialThreshold}
                      onChange={(e) => setRemedialThreshold(e.target.value === '' ? '' : Number(e.target.value))}
                      required={enableRemedialTask}
                      placeholder="e.g. 15"
                      className="h-9 text-xs bg-background"
                    />
                  </div>

                  {/* Per-Group Cutoffs when Group Totals is enabled */}
                  {useGroupTotals && (
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <div className="space-y-1">
                        <Label htmlFor="groupAThreshold" className="text-[11px] font-bold text-emerald-500">
                          Group A Cutoff (&lt;)
                        </Label>
                        <Input
                          id="groupAThreshold"
                          name="groupAThreshold"
                          type="number"
                          min="0"
                          value={groupAThreshold}
                          onChange={(e) => setGroupAThreshold(e.target.value === '' ? '' : Number(e.target.value))}
                          placeholder="e.g. 40"
                          className="h-9 text-xs bg-background border-emerald-500/40"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="groupBThreshold" className="text-[11px] font-bold text-amber-500">
                          Group B Cutoff (&lt;)
                        </Label>
                        <Input
                          id="groupBThreshold"
                          name="groupBThreshold"
                          type="number"
                          min="0"
                          value={groupBThreshold}
                          onChange={(e) => setGroupBThreshold(e.target.value === '' ? '' : Number(e.target.value))}
                          placeholder="e.g. 20"
                          className="h-9 text-xs bg-background border-amber-500/40"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="groupCThreshold" className="text-[11px] font-bold text-sky-500">
                          Group C Cutoff (&lt;)
                        </Label>
                        <Input
                          id="groupCThreshold"
                          name="groupCThreshold"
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

                  {/* Chapter Number(s) */}
                  <div className="space-y-1">
                    <Label htmlFor="remedialCustomChapters" className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>Chapter Number(s) to Write (چیپٹر نمبر):</span>
                      <span className="text-[11px] text-muted-foreground">e.g. Chapter 3 or Chapter 1, 2</span>
                    </Label>
                    <Input 
                      id="remedialCustomChapters"
                      name="remedialCustomChapters"
                      value={remedialCustomChapters}
                      onChange={(e) => setRemedialCustomChapters(e.target.value)}
                      required={enableRemedialTask}
                      placeholder="e.g. Chapter 3 or 3, 4"
                      className="h-9 text-xs bg-background"
                    />
                  </div>

                  {/* Repetition Dropdown */}
                  <div className="space-y-1">
                    <Label htmlFor="remedialRepetitions" className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>Writing Task / Repetitions:</span>
                      <span className="text-[11px] text-amber-600 font-bold">1x to 5x Dropdown</span>
                    </Label>
                    <select
                      id="remedialRepetitions"
                      name="remedialRepetitions"
                      value={remedialRepetitions}
                      onChange={(e) => setRemedialRepetitions(e.target.value as any)}
                      className="w-full h-9 px-3 rounded-xl border border-input bg-background text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="1">1 time (1 بار لکھیں)</option>
                      <option value="2">2 times (2 بار لکھیں)</option>
                      <option value="3">3 times (3 بار لکھیں)</option>
                      <option value="4">4 times (4 بار لکھیں)</option>
                      <option value="5">5 times (5 بار لکھیں)</option>
                    </select>
                  </div>

                  {/* Day of the Week Dropdown */}
                  <div className="space-y-1">
                    <Label htmlFor="remedialCheckDay" className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>Checking Day (کس دن کام چیک ہوگا؟):</span>
                      <span className="text-[11px] text-amber-600 font-bold">Day of Week</span>
                    </Label>
                    <select
                      id="remedialCheckDay"
                      name="remedialCheckDay"
                      value={remedialCheckDay}
                      onChange={(e) => setRemedialCheckDay(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl border border-input bg-background text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      {CHECK_DAY_OPTIONS.map(day => (
                        <option key={day.value} value={day.value}>{day.label}</option>
                      ))}
                    </select>
                  </div>

                  {/* Ask Parents to Visit School Toggle */}
                  <div className="p-2.5 rounded-xl border border-rose-500/25 bg-rose-500/5 space-y-1.5">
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
                    <input type="hidden" name="remedialCallParents" value={remedialCallParents ? 'true' : 'false'} />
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
                    ℹ️ Students with marks &lt; {remedialThreshold || 0} will receive this revision task in their WhatsApp result notice.
                  </p>
                </div>
              )}
            </div>
            
            <div>
              <div className="flex flex-wrap justify-between items-end gap-2 mb-2 mt-6">
                <Label className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">Spreadsheet File</Label>
                <DownloadTemplateModal 
                  actionType="marks"
                  classes={classes}
                  selectedClassName={classNameInput}
                  variant="link"
                  buttonText="Download Example Format"
                />
              </div>
              <div className="border-2 border-dashed border-border rounded-2xl p-8 flex flex-col items-center justify-center text-muted-foreground hover:bg-card hover:border-blue-400/50 transition-all duration-300 cursor-pointer relative group overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                <div className="p-3 bg-card rounded-full mb-3 group-hover:scale-110 group-hover:bg-blue-500/10 transition-all duration-300">
                  <UploadCloud className="w-8 h-8 text-muted-foreground group-hover:text-blue-400 transition-colors" />
                </div>
                <span className="text-sm font-medium text-center z-10 text-muted-foreground group-hover:text-foreground transition-colors">
                  {file ? <span className="text-primary font-bold bg-primary/10 px-3 py-1 rounded-full border border-primary/20">{file.name}</span> : 'Drag & Drop or Click to Browse'}
                </span>
                <input 
                  type="file" 
                  name="file" 
                  accept=".xlsx,.csv" 
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  required
                />
              </div>
            </div>
  
            <div className="pt-4">
              <SubmitButton />
            </div>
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
