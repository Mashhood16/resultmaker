'use client'

import React from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Printer, Send, Sun, Moon } from 'lucide-react'

interface ExportReportModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedCount: number
  modalTests: string[]
  reportSelectedTests: Set<string>
  toggleTestForReport: (test: string) => void
  availableSubjects: { id: string; name: string }[]
  reportSelectedSubjects: Set<string>
  toggleSubjectForReport: (subject: string) => void
  reportPerformanceBand: 'all' | 'top' | 'mid' | 'low'
  setReportPerformanceBand: (band: 'all' | 'top' | 'mid' | 'low') => void
  reportTheme: 'dark' | 'light'
  setReportTheme: (theme: 'dark' | 'light') => void
  isExporting: boolean
  isSendingReports?: boolean
  isReadOnly?: boolean
  onExport: () => void
  onSendToParents?: () => void
}

export function ExportReportModal({
  open,
  onOpenChange,
  selectedCount,
  modalTests,
  reportSelectedTests,
  toggleTestForReport,
  availableSubjects,
  reportSelectedSubjects,
  toggleSubjectForReport,
  reportPerformanceBand,
  setReportPerformanceBand,
  reportTheme,
  setReportTheme,
  isExporting,
  isSendingReports = false,
  isReadOnly = false,
  onExport,
  onSendToParents,
}: ExportReportModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto bg-card text-foreground border-border">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <Printer className="w-5 h-5 text-primary" />
            Configure Report
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Select which tests and subjects to aggregate for the {selectedCount} selected students.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-6 max-h-[60vh] overflow-y-auto pr-2">
          <div className="space-y-3">
            <h4 className="text-sm font-black tracking-widest text-muted-foreground uppercase">Include Tests</h4>
            {modalTests.length === 0 ? (
              <p className="text-muted-foreground text-sm">No tests available.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {modalTests.map(test => (
                  <div key={test} className="flex items-center space-x-2 bg-card border border-border p-3 rounded-lg hover:border-zinc-700 transition-colors cursor-pointer" onClick={() => toggleTestForReport(test)}>
                    <Checkbox id={`rep-test-${test}`} checked={reportSelectedTests.has(test)} onCheckedChange={() => toggleTestForReport(test)} />
                    <Label htmlFor={`rep-test-${test}`} className="flex-1 cursor-pointer font-medium text-muted-foreground text-sm">{test}</Label>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-black tracking-widest text-muted-foreground uppercase">Include Subjects</h4>
            {availableSubjects.length === 0 ? (
              <p className="text-muted-foreground text-sm">No subjects available.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {availableSubjects.map(sub => (
                  <div key={sub.id} className="flex items-center space-x-2 bg-card border border-border p-3 rounded-lg hover:border-zinc-700 transition-colors cursor-pointer" onClick={() => toggleSubjectForReport(sub.name)}>
                    <Checkbox id={`rep-sub-${sub.id}`} checked={reportSelectedSubjects.has(sub.name)} onCheckedChange={() => toggleSubjectForReport(sub.name)} />
                    <Label htmlFor={`rep-sub-${sub.id}`} className="flex-1 cursor-pointer font-medium text-muted-foreground text-sm">{sub.name}</Label>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-black tracking-widest text-muted-foreground uppercase">Performance Band (Trend Graph)</h4>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" size="sm" variant={reportPerformanceBand === 'all' ? 'default' : 'outline'} onClick={() => setReportPerformanceBand('all')} className="h-9 justify-start font-bold text-xs">
                All Students ({selectedCount})
              </Button>
              <Button type="button" size="sm" variant={reportPerformanceBand === 'top' ? 'default' : 'outline'} onClick={() => setReportPerformanceBand('top')} className="h-9 justify-start font-bold text-xs">
                Top Tier (≥ 70%)
              </Button>
              <Button type="button" size="sm" variant={reportPerformanceBand === 'mid' ? 'default' : 'outline'} onClick={() => setReportPerformanceBand('mid')} className="h-9 justify-start font-bold text-xs">
                Middle Tier (40-69%)
              </Button>
              <Button type="button" size="sm" variant={reportPerformanceBand === 'low' ? 'default' : 'outline'} onClick={() => setReportPerformanceBand('low')} className="h-9 justify-start font-bold text-xs">
                Needs Support (&lt; 40%)
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-black tracking-widest text-muted-foreground uppercase">Report Theme</h4>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" size="sm" variant={reportTheme === 'dark' ? 'default' : 'outline'} onClick={() => setReportTheme('dark')} className="h-9 justify-start font-bold text-xs">
                <Moon className="w-3.5 h-3.5 mr-2" />
                Dark (Screen)
              </Button>
              <Button type="button" size="sm" variant={reportTheme === 'light' ? 'default' : 'outline'} onClick={() => setReportTheme('light')} className="h-9 justify-start font-bold text-xs">
                <Sun className="w-3.5 h-3.5 mr-2" />
                Print-Friendly (White)
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-wrap gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="bg-transparent border-zinc-700 text-muted-foreground hover:bg-accent hover:text-foreground">
            Cancel
          </Button>
          {!isReadOnly && onSendToParents && (
            <Button
              type="button"
              onClick={onSendToParents}
              disabled={isSendingReports || isExporting || reportSelectedTests.size === 0 || reportSelectedSubjects.size === 0}
              className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg"
            >
              <Send className="w-4 h-4 mr-2" />
              {isSendingReports ? 'Queueing...' : 'Send to Parents'}
            </Button>
          )}
          <Button
            onClick={onExport}
            disabled={isExporting || isSendingReports || reportSelectedTests.size === 0 || reportSelectedSubjects.size === 0}
            className="bg-emerald-600 hover:bg-primary text-foreground shadow-lg shadow-primary/20"
          >
            <Printer className="w-4 h-4 mr-2" />
            Export PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
