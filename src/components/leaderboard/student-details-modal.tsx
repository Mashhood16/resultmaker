'use client'

import React from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { CheckCircle2, XCircle, BookX, AlertCircle, UserMinus } from 'lucide-react'
import { sanitizeHtml } from '@/lib/sanitize'
import { StudentPerformanceChart } from './student-performance-chart'
import type { StudentScore } from './types'

interface StudentDetailsModalProps {
  student: StudentScore | null
  onClose: () => void
  expandedTestDetail: string | null
  setExpandedTestDetail: (testName: string | null) => void
  isCopies: boolean
  getTierBadge: (percentage: number, isAbsent: boolean) => React.ReactNode
}

export function StudentDetailsModal({
  student,
  onClose,
  expandedTestDetail,
  setExpandedTestDetail,
  isCopies,
  getTierBadge,
}: StudentDetailsModalProps) {
  return (
    <Dialog
      open={!!student}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {student && (
        <DialogContent className="sm:max-w-3xl md:max-w-4xl lg:max-w-5xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 bg-card border-border text-foreground rounded-2xl shadow-2xl space-y-6">
          <DialogHeader className="space-y-3 pb-4 border-b border-border">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {student.rank === 1 && (
                  <div className="w-10 h-10 rounded-full bg-yellow-500/20 text-yellow-500 flex items-center justify-center font-black border border-yellow-500/40 shadow-[0_0_15px_rgba(250,204,21,0.3)] text-lg shrink-0">
                    1
                  </div>
                )}
                {student.rank === 2 && (
                  <div className="w-10 h-10 rounded-full bg-zinc-300/20 text-muted-foreground flex items-center justify-center font-black border border-zinc-300/40 text-lg shrink-0">
                    2
                  </div>
                )}
                {student.rank === 3 && (
                  <div className="w-10 h-10 rounded-full bg-amber-600/20 text-amber-500 flex items-center justify-center font-black border border-amber-600/40 text-lg shrink-0">
                    3
                  </div>
                )}
                {student.rank > 3 && (
                  <div className="w-10 h-10 rounded-full bg-background/60 text-muted-foreground flex items-center justify-center font-bold text-sm border border-border shrink-0">
                    #{student.rank}
                  </div>
                )}
                <div>
                  <DialogTitle className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
                    {student.name}
                  </DialogTitle>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
                    {student.rollNumber && (
                      <span>Roll No: <strong className="text-foreground">{student.rollNumber}</strong></span>
                    )}
                    {student.section && (
                      <>
                        <span>•</span>
                        <span>Section: <strong className="text-foreground">{student.section}</strong></span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-[10px] text-muted-foreground uppercase font-semibold">
                    {isCopies ? 'Copy Completion' : 'Overall Score'}
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-primary">
                    {student.isAbsent ? '0%' : `${student.percentage}%`}
                  </div>
                </div>
                <div>
                  {getTierBadge(student.percentage, student.isAbsent)}
                </div>
              </div>
            </div>

            {student.badges && student.badges.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {student.badges.map((b, idx) => (
                  <span
                    key={idx}
                    title={b.description}
                    className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20 text-primary font-medium"
                  >
                    <span>{b.icon}</span>
                    <span>{b.name}</span>
                  </span>
                ))}
              </div>
            )}

            {isCopies && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-between">
                  <span className="font-medium text-[11px] uppercase tracking-wider">Complete</span>
                  <span className="font-black text-sm">
                    {student.breakdown.filter((b) => b.statusCode === 'C').length}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-400 flex items-center justify-between">
                  <span className="font-medium text-[11px] uppercase tracking-wider">Incomplete</span>
                  <span className="font-black text-sm">
                    {student.breakdown.filter((b) => b.statusCode === 'I').length}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-700 dark:text-purple-400 flex items-center justify-between">
                  <span className="font-medium text-[11px] uppercase tracking-wider">Not Brought</span>
                  <span className="font-black text-sm">
                    {student.breakdown.filter((b) => b.statusCode === 'N').length}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center justify-between">
                  <span className="font-medium text-[11px] uppercase tracking-wider">Absent</span>
                  <span className="font-black text-sm">
                    {student.breakdown.filter((b) => b.statusCode === 'A').length}
                  </span>
                </div>
              </div>
            )}
          </DialogHeader>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-black text-primary uppercase tracking-[0.2em] flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                {isCopies ? 'Copy Checking History by Date' : 'Test Breakdown'}
              </h4>
              <span className="text-xs text-muted-foreground">
                {student.breakdown.length} {isCopies ? (student.breakdown.length === 1 ? 'Check' : 'Checks') : (student.breakdown.length === 1 ? 'Test' : 'Tests')}
              </span>
            </div>

            {isCopies ? (
              <div className="grid gap-2.5">
                {student.breakdown.map((item, idx) => {
                  const dateFormatted = item.testDate
                    ? new Date(item.testDate).toLocaleDateString('en-PK', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
                    : item.testName

                  return (
                    <div key={idx} className="bg-card/80 border border-border rounded-xl p-3.5 sm:p-4 space-y-2.5 hover:border-primary/40 transition-all shadow-sm">
                      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-foreground text-sm sm:text-base">{dateFormatted}</span>
                          {item.subjectName && (
                            <Badge variant="outline" className="text-xs font-semibold bg-muted/40">{item.subjectName}</Badge>
                          )}
                        </div>
                        <div>
                          {item.statusCode === 'C' && (
                            <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 font-bold px-3 py-1 flex items-center gap-1.5 text-xs">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                            </Badge>
                          )}
                          {item.statusCode === 'I' && (
                            <Badge className="bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/30 font-bold px-3 py-1 flex items-center gap-1.5 text-xs">
                              <XCircle className="w-3.5 h-3.5" /> Incomplete
                            </Badge>
                          )}
                          {item.statusCode === 'N' && (
                            <Badge className="bg-purple-500/20 text-purple-600 dark:text-purple-400 border-purple-500/30 font-bold px-3 py-1 flex items-center gap-1.5 text-xs">
                              <BookX className="w-3.5 h-3.5" /> Not Brought
                            </Badge>
                          )}
                          {item.statusCode === 'A' && (
                            <Badge className="bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/30 font-bold px-3 py-1 flex items-center gap-1.5 text-xs">
                              <UserMinus className="w-3.5 h-3.5" /> Absent
                            </Badge>
                          )}
                        </div>
                      </div>

                      {item.statusCode === 'I' && (
                        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-xs sm:text-sm flex items-start gap-2.5">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                          <div className="space-y-0.5">
                            <p className="font-bold text-rose-600 dark:text-rose-400">
                              {item.missingCount ? `${item.missingCount} ${item.missingCount === 1 ? 'Chapter' : 'Chapters'} Missing` : 'Incomplete Copy Work'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {item.missingChapters ? (
                                <>Missing Chapters: <strong className="text-foreground font-semibold underline decoration-rose-500">{item.missingChapters}</strong></>
                              ) : (
                                'Copy marked incomplete without specific chapter notes'
                              )}
                            </p>
                          </div>
                        </div>
                      )}
                      {item.statusCode === 'N' && <p className="text-xs text-muted-foreground">Student did not bring notebook/copy to class on this date.</p>}
                      {item.statusCode === 'A' && <p className="text-xs text-muted-foreground">Student was absent on this date.</p>}
                    </div>
                  )
                })}
                {student.breakdown.length === 0 && (
                  <div className="text-muted-foreground text-sm italic p-4 bg-muted/20 rounded-xl border border-border text-center">
                    No copy checking records found for this student.
                  </div>
                )}
              </div>
            ) : (
              <div className="grid gap-2.5">
                {student.breakdown.map((test, idx) => {
                  const hasDetails = Boolean(test.annotatedImage || test.feedback || test.answers || (test.questionMarks && test.questionMarks.length > 0))
                  const isExpanded = expandedTestDetail === test.testName

                  return (
                    <div key={idx} className="bg-card/70 border border-border rounded-xl p-3 sm:p-4 transition-all hover:border-primary/40 shadow-sm space-y-3">
                      <div
                        className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-0 ${hasDetails ? 'cursor-pointer select-none' : ''}`}
                        onClick={() => hasDetails && setExpandedTestDetail(isExpanded ? null : test.testName)}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                          <span className="font-bold text-foreground text-sm sm:text-base">{test.testName}</span>
                          {test.testDate && (
                            <span className="text-xs text-muted-foreground font-medium hidden sm:inline">
                              • {new Date(test.testDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                          )}
                          {hasDetails && (
                            <Badge variant="outline" className="text-[10px] text-primary border-primary/30 py-0 px-1.5 mt-1 sm:mt-0 w-fit">
                              {isExpanded ? 'Hide Details' : 'View Details'}
                            </Badge>
                          )}
                          {test.testDate && (
                            <span className="text-xs text-muted-foreground font-medium sm:hidden mt-0.5">
                              {new Date(test.testDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                          )}
                        </div>

                        <div className="flex w-full sm:w-auto justify-between sm:justify-end gap-3 sm:gap-6 text-sm items-center">
                          <span className="text-muted-foreground font-medium text-xs sm:text-sm">
                            {test.isAbsent ? (
                              <Badge variant="outline" className="text-destructive border-red-900/50 bg-red-950/40 text-xs">Absent</Badge>
                            ) : (
                              <><span className="text-foreground font-semibold">{test.obtained}</span> <span className="text-zinc-600">/</span> {test.total}</>
                            )}
                          </span>
                          <span className="font-black text-blue-400 text-sm sm:text-base min-w-[50px] text-right">
                            {test.isAbsent ? '0%' : `${test.percentage}%`}
                          </span>
                          {test.classAverage !== undefined && (
                            <Badge variant="outline" className="text-[10px] uppercase tracking-wider bg-muted/40 text-muted-foreground border-border">
                              Avg {test.classAverage}%
                            </Badge>
                          )}
                        </div>
                      </div>

                      {hasDetails && isExpanded && (
                        <div className="pt-3 border-t border-border/60 space-y-4 animate-in fade-in duration-200">
                          {test.feedback && (
                            <div className="bg-primary/10 border border-primary/20 rounded-xl p-3.5">
                              <h5 className="text-xs font-bold text-primary mb-1.5">{isCopies ? 'Status & Remarks' : "Teacher's Feedback"}</h5>
                              <p className="text-xs sm:text-sm text-foreground leading-relaxed whitespace-pre-wrap">{test.feedback}</p>
                            </div>
                          )}

                          {test.questionMarks && test.questionMarks.length > 0 && (
                            <div className="bg-muted/30 rounded-xl p-3.5 border border-border">
                              <h5 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2">Marks Breakdown</h5>
                              <div className="flex flex-wrap gap-1.5">
                                {test.questionMarks.map((qm: string, qIdx: number) => (
                                  <Badge key={qIdx} variant="secondary" className="px-2.5 py-0.5 text-xs">
                                    Q{qIdx + 1}: <span className="ml-1 font-bold text-primary">{qm || '0'}</span>
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}

                          {test.annotatedImage ? (
                            <div className="flex justify-center bg-zinc-950 rounded-xl p-3 border border-border overflow-hidden">
                                                            <img /* eslint-disable-line @next/next/no-img-element */ src={test.annotatedImage} alt="Graded Test" className="max-w-full h-auto object-contain rounded-lg shadow-lg" />
                            </div>
                          ) : test.answers ? (
                            <div className="bg-muted/20 rounded-xl p-4 border border-border overflow-hidden prose prose-invert max-w-none text-xs sm:text-sm text-foreground">
                              <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(test.answers) }} />
                            </div>
                          ) : null}
                        </div>
                      )}
                    </div>
                  )
                })}
                {student.breakdown.length === 0 && (
                  <div className="text-muted-foreground text-sm italic p-4 bg-muted/20 rounded-xl border border-border text-center">
                    No tests recorded yet.
                  </div>
                )}
              </div>
            )}
          </div>

          {!isCopies && student.breakdown.length > 1 && (
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-black text-blue-500/80 uppercase tracking-[0.2em] flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                Performance Trend
              </h4>
              <div className="bg-background/50 rounded-2xl p-4 sm:p-5 border border-border">
                <StudentPerformanceChart breakdown={student.breakdown} />
              </div>
            </div>
          )}
        </DialogContent>
      )}
    </Dialog>
  )
}
