'use client'

import React, { useRef, useState, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Download, Award, Trophy, Star, Medal } from 'lucide-react'
import { toPng } from 'html-to-image'
import { toast } from 'sonner'
import { Checkbox } from '@/components/ui/checkbox'

interface Student {
  name: string
  percentage: number
  rank: number
  isAbsent?: boolean
  breakdown: Array<{ testName: string; testDate?: string | Date | null; obtained: number; total: number; percentage: number; isAbsent: boolean }>
}

interface BatchTop3ExportProps {
  monthNames: string[]
  className: string
  subjectName: string
  initialData: Student[]
  isOverallView?: boolean
}

// Compute top 3 dense-ranked groups for a given month filter (or null = yearly/all)
function computeTop3Groups(initialData: Student[], monthFilter: string | null): { name: string; percentage: number }[] {
  let filteredStudents = initialData.map(s => ({ ...s, breakdown: [...s.breakdown] }))

  if (monthFilter) {
    filteredStudents = filteredStudents.map(student => {
      const filteredBreakdown = student.breakdown.filter(b => {
        if (!b.testDate) return false
        const d = new Date(b.testDate)
        if (isNaN(d.getTime())) return false
        return d.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) === monthFilter
      })
      let newObtained = 0
      let newTotal = 0
      let isAbsent = true
      filteredBreakdown.forEach(b => {
        if (!b.isAbsent) { newObtained += b.obtained; isAbsent = false }
        newTotal += b.total
      })
      return {
        ...student,
        breakdown: filteredBreakdown,
        obtained: newObtained,
        total: newTotal,
        percentage: newTotal > 0 ? Number(((newObtained / newTotal) * 100).toFixed(2)) : 0,
        isAbsent: filteredBreakdown.length === 0 ? true : isAbsent,
      }
    }).filter(s => s.breakdown.length > 0)
  }

  filteredStudents.sort((a, b) => {
    if (b.percentage !== a.percentage) return b.percentage - a.percentage
    return a.name.localeCompare(b.name)
  })

  const uniquePercentages = Array.from(new Set(filteredStudents.filter(s => s.isAbsent !== true).map(s => s.percentage))).sort((a, b) => b - a)
  const top3Percentages = uniquePercentages.slice(0, 3)
  return top3Percentages.map(p => {
    const tied = filteredStudents.filter(s => s.isAbsent !== true && s.percentage === p)
    return { name: tied.map(s => s.name).join(' & '), percentage: p }
  })
}

export function BatchTop3Export({ monthNames, className, subjectName, initialData, isOverallView }: BatchTop3ExportProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedMonths, setSelectedMonths] = useState<Set<string>>(new Set(monthNames))
  const [includeYearly, setIncludeYearly] = useState(true)
  const [isExporting, setIsExporting] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const toggleMonth = (m: string) => {
    setSelectedMonths(prev => {
      const next = new Set(prev)
      if (next.has(m)) next.delete(m)
      else next.add(m)
      return next
    })
  }

  const handleExport = async () => {
    const monthsToExport = Array.from(selectedMonths)
    if (monthsToExport.length === 0 && !includeYearly) {
      toast.error('Select at least one month or Yearly')
      return
    }
    setIsExporting(true)
    const toastId = toast.loading('Generating certificates...')
    try {
      // Build list of exports: { label, topStudents }
      const exports: { label: string; groups: { name: string; percentage: number }[] }[] = []
      for (const m of monthsToExport) {
        const groups = computeTop3Groups(initialData, m)
        if (groups.length > 0) exports.push({ label: m, groups })
      }
      if (includeYearly) {
        const groups = computeTop3Groups(initialData, null)
        if (groups.length > 0) exports.push({ label: 'Yearly', groups })
      }

      // Render each into hidden container sequentially
      if (!containerRef.current) throw new Error('Container not ready')
      containerRef.current.innerHTML = ''
      for (const exp of exports) {
        const wrapper = document.createElement('div')
        wrapper.className = 'cert-wrapper'
        wrapper.style.width = '800px'
        wrapper.style.marginBottom = '20px'
        containerRef.current.appendChild(wrapper)

        // Use React? We'll build DOM via a temp render. Instead, use a simpler approach: create the certificate markup manually.
        // For simplicity, render a minimal certificate card.
        const title = exp.label === 'Yearly' ? 'Stars of the Year' : 'Stars of the Month'
        wrapper.innerHTML = `
          <div style="width:800px;height:600px;background:linear-gradient(135deg,#09090b,#18181b);border:1px solid #27272a;border-radius:24px;padding:32px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:sans-serif;color:white;position:relative;overflow:hidden;">
            <div style="position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(to right,transparent,#eab308,transparent);"></div>
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
              <span style="color:#eab308;font-size:32px;">★</span>
              <h2 style="font-size:32px;font-weight:900;color:transparent;background:linear-gradient(to right,#fef08a,#eab308,#fef08a);-webkit-background-clip:text;background-clip:text;letter-spacing:0.1em;text-transform:uppercase;margin:0;">${title}</h2>
              <span style="color:#eab308;font-size:32px;">★</span>
            </div>
            <h1 style="font-size:44px;font-weight:900;color:#fde047;margin:0 0 16px 0;letter-spacing:-0.02em;">${exp.label === 'Yearly' ? new Date().getFullYear() : exp.label}</h1>
            <div style="background:rgba(24,24,27,0.8);border:1px solid rgba(63,63,70,0.5);border-radius:999px;padding:8px 24px;margin-bottom:32px;">
              <p style="font-size:18px;font-weight:700;margin:0;"><span style="color:white;">${className}</span> <span style="color:#71717a;margin:0 8px;">•</span> <span style="color:#fbbf24;">${subjectName}</span></p>
            </div>
            <div style="display:flex;align-items:flex-end;justify-content:center;gap:16px;width:100%;flex:1;padding:0 32px 16px;">
              ${exp.groups.map((s, i) => {
                const isFirst = i === 0
                const isSecond = i === 1
                const color = isFirst ? '#eab308' : isSecond ? '#cbd5e1' : '#fb923c'
                const bg = isFirst ? '#3a2a10' : isSecond ? '#1e293b' : '#3a2416'
                const height = isFirst ? '192px' : isSecond ? '144px' : '112px'
                const label = isFirst ? '1ST' : isSecond ? '2ND' : '3RD'
                const fontSize = isFirst ? '56px' : isSecond ? '36px' : '28px'
                return `
                  <div style="flex:1;display:flex;flex-direction:column;align-items:center;">
                    <div style="background:${bg};border:2px solid ${color};border-radius:16px;padding:16px;width:${isFirst ? '110%' : '100%'};text-align:center;margin-bottom:12px;${isFirst ? 'transform:translateY(-16px);' : ''}">
                      <div style="font-size:${isFirst ? '24px' : '18px'};font-weight:900;color:white;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${s.name}</div>
                      <div style="font-size:${isFirst ? '20px' : '16px'};font-weight:900;color:${color};background:rgba(0,0,0,0.3);border-radius:8px;padding:4px 0;margin-top:8px;">${s.percentage}%</div>
                    </div>
                    <div style="width:100%;height:${height};background:linear-gradient(to top,${bg},transparent);border-top:4px solid ${color};border-radius:12px 12px 0 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;">
                      <span style="font-size:${fontSize};font-weight:900;color:${color};letter-spacing:-0.05em;">${label}</span>
                    </div>
                  </div>
                `
              }).join('')}
            </div>
            <div style="position:absolute;bottom:20px;right:32px;display:flex;align-items:center;gap:8px;opacity:0.6;">
              <span style="color:#71717a;font-size:10px;font-weight:900;letter-spacing:0.3em;text-transform:uppercase;">Official Merit Certificate</span>
            </div>
          </div>
        `
      }

      // Download each
      const wrappers = containerRef.current.querySelectorAll('.cert-wrapper > div') as NodeListOf<HTMLElement>
      let idx = 0
      for (const exp of exports) {
        const el = wrappers[idx] as HTMLElement
        const dataUrl = await toPng(el, { quality: 1.0, pixelRatio: 3, backgroundColor: '#09090b' })
        const link = document.createElement('a')
        const safeLabel = exp.label.replace(/\s+/g, '_')
        link.download = `Top_3_${className}_${safeLabel}.png`
        link.href = dataUrl
        link.click()
        await new Promise(r => setTimeout(r, 300))
        idx++
      }
      toast.success(`Exported ${exports.length} certificate(s)`, { id: toastId })
    } catch (error: any) {
      toast.error(`Failed to export: ${error.message}`, { id: toastId })
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <>
      <Button
        variant="outline"
        className="bg-indigo-600/10 text-indigo-400 border-indigo-500/30 hover:bg-indigo-600/20 shadow-sm whitespace-nowrap text-xs sm:text-sm px-2 sm:px-3 py-1.5 sm:py-2"
        onClick={() => setIsOpen(true)}
      >
        <Download className="w-4 h-4 mr-2" />
        Batch Export Top 3
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-lg font-bold mb-4">Batch Export Top 3 Certificates</h3>
            <p className="text-sm text-muted-foreground mb-4">Select months to export. Yearly exports top 3 across all data.</p>
            <div className="space-y-2 max-h-60 overflow-y-auto mb-4">
              {monthNames.map(m => (
                <label key={m} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox checked={selectedMonths.has(m)} onCheckedChange={() => toggleMonth(m)} />
                  <span className="text-sm">{m}</span>
                </label>
              ))}
              <label className="flex items-center gap-2 cursor-pointer border-t border-border pt-2 mt-2">
                <Checkbox checked={includeYearly} onCheckedChange={(v) => setIncludeYearly(!!v)} />
                <span className="text-sm font-semibold">Yearly (All Data)</span>
              </label>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isExporting}>Cancel</Button>
              <Button onClick={handleExport} disabled={isExporting} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                {isExporting ? 'Exporting...' : 'Export Selected'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden container for rendering certificates */}
      <div ref={containerRef} style={{ position: 'absolute', left: '-9999px', top: 0 }} />
    </>
  )
}
