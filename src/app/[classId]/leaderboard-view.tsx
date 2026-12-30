'use client'

import React, { useState, useMemo, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Search, Printer, ArrowUp, ArrowDown, Minus, Filter, Award, CheckCircle2, XCircle, BookX, UserMinus, Trophy, ChevronRight, ChevronDown } from 'lucide-react'
import { ConsolidatedReport } from '@/components/consolidated-report'
import { toPng } from 'html-to-image'
import jsPDF from 'jspdf'
import { toast } from 'sonner'
import { fetchComprehensiveScores, fetchOverallMonthlyTop3, fetchSchoolBranding, sendReportSummariesToParents } from '@/app/actions/result-card-actions'
import type { SchoolReportBranding } from '@/components/consolidated-report'
import { MonthlyCertificate } from '@/components/monthly-certificate'
import { BatchTop3Export } from '@/components/batch-top3-export'
import { TestTopPerformerExport } from '@/components/test-top-performer-export'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LeaderboardPodium } from '@/components/leaderboard/leaderboard-podium'
import { StudentDetailsModal } from '@/components/leaderboard/student-details-modal'
import { ExportReportModal } from '@/components/leaderboard/export-report-modal'
import type { StudentScore, LeaderboardViewProps } from '@/components/leaderboard/types'

export function LeaderboardView({ initialData, classId, className, availableSubjects, lastTestName, allClassTests, isReadOnly = false, isCopies = false, selectedSubjectName, isOverallView = false }: LeaderboardViewProps) {
  const [search, setSearch] = useState('')
  const [selectedTestFilter, setSelectedTestFilter] = useState<string>('all')
  const [selectedMonthFilter, setSelectedMonthFilter] = useState<string>('all')
  const [selectedStudentForModal, setSelectedStudentForModal] = useState<StudentScore | null>(null)
  const [expandedTestDetail, setExpandedTestDetail] = useState<string | null>(null)
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set())
  const [isExporting, setIsExporting] = useState(false)
  const [overallMonthlyTop3, setOverallMonthlyTop3] = useState<{name: string, percentage: number, rank: number}[]>([])
  
  useEffect(() => {
    if (selectedMonthFilter !== 'all') {
      fetchOverallMonthlyTop3(classId, selectedMonthFilter).then(data => setOverallMonthlyTop3(data))
    } else {
      setOverallMonthlyTop3([])
    }
  }, [selectedMonthFilter, classId])
  // Report Modal State
  const [isReportModalOpen, setIsReportModalOpen] = useState(false)
  const [reportSelectedTests, setReportSelectedTests] = useState<Set<string>>(new Set())
  const [reportSelectedSubjects, setReportSelectedSubjects] = useState<Set<string>>(new Set())
  const [reportPerformanceBand, setReportPerformanceBand] = useState<'all' | 'top' | 'mid' | 'low'>('all')
  const [reportTheme, setReportTheme] = useState<'dark' | 'light'>('dark')
  const [isSendingReports, setIsSendingReports] = useState(false)
  const [schoolBrandingInfo, setSchoolBrandingInfo] = useState<{ className: string; school: SchoolReportBranding } | null>(null)
  const [reportData, setReportData] = useState<{
    students: any[]
    tableColumns: string[]
    selectedTests: string[]
    performanceBand: 'all' | 'top' | 'mid' | 'low'
  } | null>(null)

  useEffect(() => {
    fetchSchoolBranding(classId).then(info => {
      if (info) setSchoolBrandingInfo(info)
    }).catch(() => {})
  }, [classId])

  
  const availableMonths = useMemo(() => {
    const months = new Set<string>()
    initialData.forEach(student => {
      student.breakdown.forEach(b => {
        if (b.testDate) {
          const d = new Date(b.testDate)
          if (!isNaN(d.getTime())) {
            const monthYear = d.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
            months.add(monthYear)
          }
        }
      })
    })
    return Array.from(months).sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
  }, [initialData])
  
  const uniqueTests = useMemo(() => {
    const tests = new Set<string>()
    initialData.forEach(student => {
      student.breakdown.forEach(b => tests.add(b.testName))
    })
    return Array.from(tests)
  }, [initialData])

  const testMonths = useMemo(() => {
    const map = new Map<string, Set<string>>()
    initialData.forEach(student => {
      student.breakdown.forEach(b => {
        if (!b.testDate) return
        const d = new Date(b.testDate)
        if (isNaN(d.getTime())) return
        const monthYear = d.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
        if (!map.has(b.testName)) map.set(b.testName, new Set())
        map.get(b.testName)!.add(monthYear)
      })
    })
    return map
  }, [initialData])

  const allTests = allClassTests && allClassTests.length > 0 ? allClassTests : uniqueTests

  const testsInSelectedMonth = useMemo(() => {
    if (selectedMonthFilter === 'all') return allTests
    return allTests.filter(t => testMonths.get(t)?.has(selectedMonthFilter))
  }, [allTests, selectedMonthFilter, testMonths])

  const modalTests = useMemo(() => {
    if (allClassTests && allClassTests.length > 0) return allClassTests
    return uniqueTests
  }, [allClassTests, uniqueTests])

  // When a specific test is selected, disable the month filter
  useEffect(() => {
    if (selectedTestFilter !== 'all') {
      setSelectedMonthFilter('all')
    }
  }, [selectedTestFilter])

  // When the month changes, reset the test filter if it is no longer available
  useEffect(() => {
    if (selectedMonthFilter !== 'all' && selectedTestFilter !== 'all') {
      if (!testsInSelectedMonth.includes(selectedTestFilter)) {
        setSelectedTestFilter('all')
      }
    }
  }, [selectedMonthFilter, selectedTestFilter, testsInSelectedMonth])

  const openReportModal = () => {
    setReportSelectedTests(new Set(modalTests))
    setReportSelectedSubjects(new Set(availableSubjects.map(s => s.name)))
    setReportPerformanceBand('all')
    setIsReportModalOpen(true)
  }

  const handleExport = async () => {
    setIsReportModalOpen(false)
    setIsExporting(true)
    const toastId = toast.loading('Fetching multi-subject performance data...')
    try {
      if (selectedStudents.size === 0) throw new Error('No students selected')
      if (reportSelectedSubjects.size === 0) throw new Error('No subjects selected')
      
      const orderedSelectedTests = modalTests.filter(t => reportSelectedTests.has(t))
      const orderedSelectedSubjects = availableSubjects.map(s => s.name).filter(s => reportSelectedSubjects.has(s))
      
      const data = await fetchComprehensiveScores(
        classId,
        Array.from(selectedStudents),
        orderedSelectedTests,
        orderedSelectedSubjects
      )

      const isSingleStudentRawMode = selectedStudents.size === 1
      let tableCols: string[] = []

      // Map the multi-subject data to the structure ConsolidatedReport expects,
      const mappedStudents = data.map(s => {
        const totalObtained = s.subjects.reduce((sum, subj) => sum + subj.rawObtained, 0)
        const totalTotal = s.subjects.reduce((sum, subj) => sum + subj.rawTotal, 0)
        const percentage = totalTotal > 0 ? (totalObtained / totalTotal) * 100 : 0
        
        let breakdown: any[] = []
        if (isSingleStudentRawMode && s.rawScores) {
          // Sort raw scores by test name then subject name to group them nicely
          const sortedRaw = [...s.rawScores].sort((a, b) => {
            if (a.testName !== b.testName) return a.testName.localeCompare(b.testName)
            return a.subjectName.localeCompare(b.subjectName)
          })
          
          breakdown = sortedRaw.map(rs => ({
            testName: `${rs.subjectName} - ${rs.testName}`,
            obtained: rs.obtained,
            total: rs.total,
            percentage: rs.percentage,
            isAbsent: rs.isAbsent
          }))
          
          if (tableCols.length === 0) {
            tableCols = sortedRaw.map(rs => `${rs.subjectName} - ${rs.testName}`)
          }
        } else {
          breakdown = s.subjects.map(subj => ({
            testName: subj.subjectName,
            obtained: subj.rawObtained,
            total: subj.rawTotal,
            percentage: subj.rawTotal > 0 ? Number(((subj.rawObtained / subj.rawTotal) * 100).toFixed(2)) : 0,
            isAbsent: subj.isAbsent
          }))
          tableCols = orderedSelectedSubjects
        }
        
        return {
          id: s.studentId,
          name: s.name,
          rollNumber: s.rollNumber,
          rank: 0,
          obtained: totalObtained,
          total: totalTotal,
          percentage: Number(percentage.toFixed(2)),
          breakdown: breakdown,
          testBreakdown: s.tests.map(t => ({
            testName: t.testName,
            obtained: t.rawObtained,
            total: t.rawTotal,
            percentage: t.percentage,
            isAbsent: t.isAbsent
          }))
        }
      })

      mappedStudents.sort((a, b) => {
        if (b.percentage !== a.percentage) return b.percentage - a.percentage;
        return a.name.localeCompare(b.name);
      })
      mappedStudents.forEach((s, idx) => s.rank = idx + 1)

      setReportData({
        students: mappedStudents,
        tableColumns: tableCols,
        selectedTests: isSingleStudentRawMode ? tableCols : orderedSelectedTests,
        performanceBand: reportPerformanceBand
      })
      
      // Give the DOM a moment to render the updated ConsolidatedReport 
      await new Promise(resolve => setTimeout(resolve, 900))

      const JsPDFConstructor = typeof jsPDF === 'function' ? jsPDF : (window as any).jspdf?.jsPDF || (jsPDF as any).jsPDF
      if (!JsPDFConstructor) throw new Error('jsPDF is not loaded correctly')
      
      toast.loading(`Capturing report sections...`, { id: toastId })

      const pdf = new JsPDFConstructor('p', 'pt', 'a4')
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()

      const bgHex = reportTheme === 'light' ? '#ffffff' : '#09090b'

      // Capture an element into PDF, snapping multi-page breaks to <tr> row boundaries so no student row is ever cut in half
      const captureAndAdd = async (elementId: string, isFirstPage: boolean) => {
        const el = document.getElementById(elementId)
        if (!el) return;

        const pixelRatio = 2
        const imgData = await toPng(el, { pixelRatio, backgroundColor: bgHex, cacheBust: true })
        const elRect = el.getBoundingClientRect()
        const cssWidth = elRect.width || el.scrollWidth || 900
        const cssHeight = elRect.height || el.scrollHeight
        const pageMaxCssHeight = (pdfHeight * cssWidth) / pdfWidth

        if (cssHeight <= pageMaxCssHeight) {
          if (!isFirstPage) pdf.addPage()
          pdf.setFillColor(bgHex)
          pdf.rect(0, 0, pdfWidth, pdfHeight, 'F')
          const imgHeight = (cssHeight * pdfWidth) / cssWidth
          pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, imgHeight)
          return
        }

        // Measure <tr> boundaries relative to `el`
        const rowElements = Array.from(el.querySelectorAll('tbody tr'))
        const rowBounds = rowElements.map((tr) => {
          const r = tr.getBoundingClientRect()
          return {
            top: r.top - elRect.top,
            bottom: r.bottom - elRect.top,
          }
        })

        const slices: Array<{ startY: number; endY: number }> = []
        let sliceStart = 0
        while (sliceStart < cssHeight - 1) {
          const maxEnd = sliceStart + pageMaxCssHeight
          if (maxEnd >= cssHeight) {
            slices.push({ startY: sliceStart, endY: cssHeight })
            break
          }

          // Find the last row that fits completely within [sliceStart, maxEnd]
          let safeEnd = sliceStart
          for (const row of rowBounds) {
            if (row.bottom <= maxEnd && row.bottom > safeEnd) {
              safeEnd = row.bottom
            }
          }

          // Fallback to fixed page height only if a single row exceeds an entire page
          if (safeEnd <= sliceStart) {
            safeEnd = maxEnd
          }

          slices.push({ startY: sliceStart, endY: safeEnd })
          sliceStart = safeEnd
        }

        const loadedImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image()
          img.onload = () => resolve(img)
          img.onerror = reject
          img.src = imgData
        })

        const scaleY = loadedImg.naturalHeight / cssHeight

        for (let idx = 0; idx < slices.length; idx++) {
          const { startY, endY } = slices[idx]
          const sliceCssHeight = endY - startY
          if (sliceCssHeight <= 0) continue

          const srcY = Math.round(startY * scaleY)
          const srcH = Math.min(loadedImg.naturalHeight - srcY, Math.max(1, Math.round(sliceCssHeight * scaleY)))

          const sliceCanvas = document.createElement('canvas')
          sliceCanvas.width = loadedImg.naturalWidth
          sliceCanvas.height = srcH
          const ctx = sliceCanvas.getContext('2d')
          if (!ctx) continue

          ctx.fillStyle = bgHex
          ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height)
          ctx.drawImage(
            loadedImg,
            0,
            srcY,
            loadedImg.naturalWidth,
            srcH,
            0,
            0,
            loadedImg.naturalWidth,
            srcH
          )

          if (!isFirstPage || idx > 0) {
            pdf.addPage()
          }
          pdf.setFillColor(bgHex)
          pdf.rect(0, 0, pdfWidth, pdfHeight, 'F')

          const pdfSliceHeight = (sliceCssHeight * pdfWidth) / cssWidth
          pdf.addImage(sliceCanvas.toDataURL('image/png'), 'PNG', 0, 0, pdfWidth, pdfSliceHeight)
        }
      }

      // Capture sections
      pdf.setFillColor(bgHex)
      pdf.rect(0, 0, pdfWidth, pdfHeight, 'F') // Fill first page background before first capture
      
      await captureAndAdd('report-table-section', true)
      await captureAndAdd('report-bar-chart', false)
      await captureAndAdd('report-line-chart', false)
      
      pdf.save('Class_Performance_Report.pdf')
      toast.success(`Exported performance report!`, { id: toastId })
    } catch (e: any) {
      console.error(e)
      toast.error(`Export failed: ${e.message}`, { id: toastId, duration: 5000 })
    } finally {
      setIsExporting(false)
      setReportData(null)
    }
  }

  const handleSendReportToParents = async () => {
    setIsSendingReports(true)
    const toastId = toast.loading('Queueing parent report summaries...')
    try {
      if (selectedStudents.size === 0) throw new Error('No students selected')
      if (reportSelectedTests.size === 0) throw new Error('No tests selected')
      if (reportSelectedSubjects.size === 0) throw new Error('No subjects selected')

      const orderedSelectedTests = modalTests.filter(t => reportSelectedTests.has(t))
      const orderedSelectedSubjects = availableSubjects.map(s => s.name).filter(s => reportSelectedSubjects.has(s))

      const res = await sendReportSummariesToParents({
        classId,
        studentIds: Array.from(selectedStudents),
        selectedTests: orderedSelectedTests,
        selectedSubjects: orderedSelectedSubjects,
      })

      setIsReportModalOpen(false)
      toast.success(
        `Queued ${res.queued} WhatsApp report summaries${res.skippedNoPhone > 0 ? ` (${res.skippedNoPhone} missing phone)` : ''}.`,
        { id: toastId }
      )
    } catch (e: any) {
      toast.error(e?.message || 'Failed to send parent reports.', { id: toastId })
    } finally {
      setIsSendingReports(false)
    }
  }

  const toggleTestForReport = (test: string) => {
    const next = new Set(reportSelectedTests)
    if (next.has(test)) next.delete(test)
    else next.add(test)
    setReportSelectedTests(next)
  }

  const toggleSubjectForReport = (subject: string) => {
    const next = new Set(reportSelectedSubjects)
    if (next.has(subject)) next.delete(subject)
    else next.add(subject)
    setReportSelectedSubjects(next)
  }

  const toggleStudent = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const newSet = new Set(selectedStudents)
    if (newSet.has(id)) newSet.delete(id)
    else newSet.add(id)
    setSelectedStudents(newSet)
  }

  const toggleAll = () => {
    if (selectedStudents.size === filteredData.length) {
      setSelectedStudents(new Set())
    } else {
      setSelectedStudents(new Set(filteredData.map(s => s.id)))
    }
  }

  // Confetti removed per user request

  // Calculate active dataset based on selected test filter
  const activeData = useMemo(() => {
    let filteredStudents = initialData.map(s => ({ ...s }));
    
    // Calculate initial All Time ranks
    let initialRank = 1;
    filteredStudents.forEach((student, idx) => {
      if (idx > 0 && student.percentage < filteredStudents[idx - 1].percentage) {
        initialRank = idx + 1;
      }
      student.rank = initialRank;
      student.overallRank = initialRank;
    });

    // Filter by Month first if selected (only when no specific test is chosen)
    if (selectedMonthFilter !== 'all' && selectedTestFilter === 'all') {
      filteredStudents = filteredStudents.map(student => {
        // Only keep breakdown items that match the month
        const filteredBreakdown = student.breakdown.filter(b => {
          if (!b.testDate) return false;
          const d = new Date(b.testDate);
          if (isNaN(d.getTime())) return false;
          return d.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) === selectedMonthFilter;
        });
        
        let newObtained = 0;
        let newTotal = 0;
        let isAbsent = true;
        
        filteredBreakdown.forEach(b => {
          if (!b.isAbsent) {
            newObtained += b.obtained;
            isAbsent = false;
          }
          newTotal += b.total; // total is always added
        });
        
        return {
          ...student,
          breakdown: filteredBreakdown,
          obtained: newObtained,
          total: newTotal,
          percentage: newTotal > 0 ? Number(((newObtained / newTotal) * 100).toFixed(2)) : 0,
          isAbsent: filteredBreakdown.length === 0 ? true : isAbsent
        };
      }).filter(s => s.breakdown.length > 0); // Only keep students who have tests in this month

      // Recalculate ranks for the month
      filteredStudents.sort((a, b) => {
        if (b.percentage !== a.percentage) return b.percentage - a.percentage;
        return a.name.localeCompare(b.name);
      });
      let rank = 1;
      filteredStudents.forEach((student, idx) => {
        if (idx > 0 && student.percentage < filteredStudents[idx - 1].percentage) {
          rank = idx + 1;
        }
        student.rank = rank;
        student.rankChange = student.overallRank ? student.overallRank - rank : 0;
      });
    }

    if (selectedTestFilter === 'all') {
      return filteredStudents;
    }

    // Filter and recalculate ranks and scores for the selected test
    const testStudents = filteredStudents.map(student => {
      const matchingTests = student.breakdown.filter(b => String(b.testName ?? '').trim().toLowerCase() === String(selectedTestFilter ?? '').trim().toLowerCase())
      const hasMatch = matchingTests.length > 0
      const allAbsent = hasMatch && matchingTests.every(t => t.isAbsent)
      const obtained = allAbsent ? 0 : matchingTests.reduce((sum, t) => sum + (t.isAbsent ? 0 : (t.obtained || 0)), 0)
      const total = matchingTests.reduce((sum, t) => sum + (t.total || 0), 0)
      const percentage = total > 0 ? Number(((obtained / total) * 100).toFixed(2)) : 0
      const isAbsent = !hasMatch || allAbsent

      return {
        ...student,
        obtained,
        total,
        percentage,
        isAbsent,
        overallRank: student.rank,
        rank: 0,
        previousRank: student.rank, // Compare against overall standing
        rankChange: 0
      }
    })


    // Sort: present students first by percentage descending, then absent students
    testStudents.sort((a, b) => {
      if (a.isAbsent && !b.isAbsent) return 1
      if (!a.isAbsent && b.isAbsent) return -1
      if (b.percentage !== a.percentage) return b.percentage - a.percentage
      return a.name.localeCompare(b.name)
    })

    let tRank = 1
    testStudents.forEach((student, idx) => {
      if (idx > 0) {
        const prev = testStudents[idx - 1]
        if (student.isAbsent && prev.isAbsent) {
          // Both absent: share same rank
        } else if (student.percentage < prev.percentage || (student.isAbsent && !prev.isAbsent)) {
          tRank = idx + 1
        }
      }
      student.rank = tRank
      // rankChange: positive if test rank is better than overall rank (e.g. overall #5, test #2 -> +3)
      student.rankChange = student.overallRank - tRank
    })

    return testStudents
  }, [initialData, selectedMonthFilter, selectedTestFilter])

  
  const analyticsData = useMemo(() => {
    // 1. Trend Data (Line Chart)
    const testAverages = new Map<string, { total: number, count: number, date?: string }>()
    activeData.forEach(student => {
      student.breakdown.forEach(b => {
        if (!b.isAbsent) {
          if (!testAverages.has(b.testName)) {
            testAverages.set(b.testName, { total: 0, count: 0, date: b.testDate as string })
          }
          const t = testAverages.get(b.testName)!
          t.total += b.percentage
          t.count += 1
        }
      })
    })
    
    const trendData = Array.from(testAverages.entries()).map(([testName, data]) => ({
      testName,
      average: data.count > 0 ? Number((data.total / data.count).toFixed(2)) : 0,
      date: data.date
    }))
    
    // Sort chronologically if possible
    trendData.sort((a, b) => {
      if (a.date && b.date) return new Date(a.date).getTime() - new Date(b.date).getTime()
      return 0
    })

    // 2. Grade Distribution (Bar Chart) for the latest test (or all if 'all')
    const distribution = { A: 0, B: 0, C: 0, F: 0 }
    activeData.forEach(student => {
      if (student.isAbsent) return
      if (student.percentage >= 85) distribution.A++
      else if (student.percentage >= 70) distribution.B++
      else if (student.percentage >= 50) distribution.C++
      else distribution.F++
    })

    const gradeDistributionData = [
      { grade: 'Platinum (85%+)', count: distribution.A, color: '#3b82f6' },
      { grade: 'Gold (70-84%)', count: distribution.B, color: '#f59e0b' },
      { grade: 'Silver (50-69%)', count: distribution.C, color: '#a1a1aa' },
      { grade: 'Bronze (<50%)', count: distribution.F, color: '#b45309' },
    ]

    return { trendData, gradeDistributionData }
  }, [activeData])
  
  const filteredData = useMemo(() => {
    if (!search) return activeData
    const lowerSearch = search.toLowerCase()
    return activeData.filter(
      (student) =>
        student.name.toLowerCase().includes(lowerSearch) ||
        (student.section && student.section.toLowerCase().includes(lowerSearch))
    )
  }, [activeData, search])

  // Get Top 3 using dense ranking (unique percentages)
  const uniquePercentages = Array.from(new Set(activeData.filter(s => !s.isAbsent).map(s => s.percentage))).sort((a, b) => b - a)
  const top3Percentages = uniquePercentages.slice(0, 3)
  
  // Find all students who match these top 3 percentages
  const top3Students = activeData.filter(s => !s.isAbsent && top3Percentages.includes(s.percentage))
  
  // Group them for the podium display
  const first = top3Students.filter(s => s.percentage === top3Percentages[0])
  const second = top3Students.filter(s => s.percentage === top3Percentages[1])
  const third = top3Students.filter(s => s.percentage === top3Percentages[2])

  const getTierBadge = (percentage: number, isAbsent: boolean) => {
    if (isAbsent) return <Badge variant="destructive" className="bg-red-600">Absent</Badge>
    if (percentage >= 85) return <Badge className="bg-gradient-to-r from-blue-400 to-indigo-500">Platinum</Badge>
    if (percentage >= 70) return <Badge className="bg-gradient-to-r from-amber-300 to-yellow-500 text-black">Gold</Badge>
    if (percentage >= 50) return <Badge className="bg-gradient-to-r from-zinc-300 to-zinc-400 text-black">Silver</Badge>
    return <Badge className="bg-amber-700">Bronze</Badge>
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-700">

      {/* Test Filter Info Banner */}
      {selectedTestFilter !== 'all' && (
        <div className="flex justify-center pt-2">
          <Badge variant="outline" className="bg-primary/10 border-primary/30 text-primary px-4 py-1.5 text-xs font-bold flex items-center gap-2 shadow-sm">
            <Filter className="w-3.5 h-3.5" />
            Filtered to Test: <span className="underline">{selectedTestFilter}</span>
          </Badge>
        </div>
      )}




      {/* Podium Display - Glassmorphism & Metallic Aesthetic */}
      {top3Students.length > 0 && (
        <LeaderboardPodium first={first} second={second} third={third} />
      )}

      {/* Leaderboard Table */}
      <Card className="bg-card border-border max-w-6xl mx-auto overflow-hidden shadow-2xl backdrop-blur-2xl rounded-3xl">
        <CardContent className="p-0">
          <div className="p-6 border-b border-border bg-background/20 flex flex-col md:flex-row gap-4 items-stretch md:items-end">

            <div className="flex flex-1 flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-end min-w-0">
              <div className="relative w-full sm:w-48 md:w-64 group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Search className="w-5 h-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                </div>
                <Input 
                  placeholder="Search by student name or section..." 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="bg-transparent border-border text-foreground pl-12 h-11 rounded-xl focus-visible:ring-1 focus-visible:ring-primary/50 transition-all placeholder:text-zinc-600 shadow-inner"
                />
              </div>

              {/* Month Filter */}
              {availableMonths.length > 0 && (
                <div className="space-y-1 w-full sm:w-auto sm:shrink-0">
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Month</label>
                  <Select value={selectedMonthFilter} onValueChange={(v) => setSelectedMonthFilter(v ?? '')} disabled={selectedTestFilter !== 'all'}>
                    <SelectTrigger className="w-full sm:w-[180px] h-11 bg-card/80 border-border rounded-xl shrink-0 disabled:opacity-50">
                      <SelectValue placeholder="All Time" />
                    </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Time</SelectItem>
                    {availableMonths.map(m => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                </div>
              )}


              {/* Test / Date Dropdown Filter */}
              {allTests.length > 0 && (
                <div className="space-y-1 w-full sm:w-auto sm:shrink-0">
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{isCopies ? 'Date' : 'Test'}</label>
                  <Select value={selectedTestFilter} onValueChange={(v) => setSelectedTestFilter(v ?? '')}>
                    <SelectTrigger className="w-full sm:w-[180px] h-11 bg-card/80 border-border rounded-xl shrink-0">
                      <SelectValue placeholder={isCopies ? "All Dates" : "All Tests"} />
                    </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{isCopies ? "All Dates" : "All Tests"}</SelectItem>
                    {testsInSelectedMonth.map(test => (
                      <SelectItem key={test} value={test}>{test}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                </div>
              )}

          </div>

          {/* Action buttons group */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Monthly / Yearly Export Buttons */}
            {availableMonths.length > 0 && (
              <div className="flex flex-wrap gap-2">
                  {selectedMonthFilter !== 'all' && !isOverallView && top3Students.length > 0 && (
                    <MonthlyCertificate 
                      monthName={selectedMonthFilter} 
                      className={className || classId}
                      subjectName={selectedSubjectName || "Subject"}
                      topStudents={top3Students.map(s => ({ name: s.name, percentage: s.percentage, rank: s.rank }))}
                      buttonLabel={
                        <>
                          <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-2" />
                          {selectedSubjectName ? `${selectedSubjectName} Top 3` : 'Subject Top 3'}
                        </>
                      }
                    />
                  )}
                  {selectedMonthFilter !== 'all' && isOverallView && overallMonthlyTop3.length > 0 && (
                    <MonthlyCertificate 
                      monthName={selectedMonthFilter} 
                      className={className || classId} 
                      subjectName="Overall Class Performance"
                      topStudents={overallMonthlyTop3}
                      buttonLabel={
                        <>
                          <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-2" />
                          Overall Top 3
                        </>
                      }
                    />
                  )}
                  <BatchTop3Export
                    monthNames={availableMonths}
                    className={className || classId}
                    subjectName={isOverallView ? "Overall Class Performance" : (selectedSubjectName || "Subject")}
                    initialData={initialData}
                    isOverallView={isOverallView}
                  />
                </div>
              )}
              {selectedTestFilter !== 'all' && top3Students.length > 0 && (
                <TestTopPerformerExport
                  testName={selectedTestFilter}
                  className={className || classId}
                  subjectName={isOverallView ? "Overall Class Performance" : (selectedSubjectName || "Subject")}
                  topStudents={top3Students.map(s => ({ name: s.name, percentage: s.percentage, obtained: s.obtained, total: s.total }))}
                />
              )}

            {selectedStudents.size > 0 && (
              <Button onClick={openReportModal} disabled={isExporting} className="bg-emerald-600 hover:bg-primary text-foreground rounded-xl shadow-lg shadow-primary/20 disabled:opacity-50 text-xs sm:text-sm px-2 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap">
                <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-2" />
                {isExporting ? 'Generating...' : `Export Report`}
              </Button>
            )}
          </div>
        </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="w-12 pl-6">
                    <input type="checkbox" checked={filteredData.length > 0 && selectedStudents.size === filteredData.length} onChange={toggleAll} className="w-4 h-4 rounded border-zinc-500 bg-accent accent-primary cursor-pointer" />
                  </TableHead>
                  <TableHead className="w-28 font-bold text-muted-foreground uppercase tracking-widest text-[10px]">
                    {selectedTestFilter === 'all' ? 'Rank & Movement' : (isCopies ? 'Rank' : 'Test Rank')}
                  </TableHead>
                  <TableHead className="font-bold text-muted-foreground uppercase tracking-widest text-[10px]">Student Name</TableHead>
                  <TableHead className="font-bold text-muted-foreground uppercase tracking-widest text-[10px]">Roll No.</TableHead>
                  <TableHead className="font-bold text-muted-foreground uppercase tracking-widest text-[10px]">Section</TableHead>
                  <TableHead className="text-right font-bold text-muted-foreground uppercase tracking-widest text-[10px]">
                    {isCopies ? (selectedTestFilter === 'all' ? 'Complete Copies' : 'Check Status') : (selectedTestFilter === 'all' ? 'Total Marks' : 'Test Marks')}
                  </TableHead>
                  <TableHead className="text-right font-bold text-muted-foreground uppercase tracking-widest text-[10px]">
                    {isCopies ? (selectedTestFilter === 'all' ? 'Completion %' : 'Missing Chapters') : (selectedTestFilter === 'all' ? 'Overall %' : 'Test %')}
                  </TableHead>
                  <TableHead className="text-right font-bold text-muted-foreground uppercase tracking-widest text-[10px] pr-6">Tier</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground py-20 text-lg">
                      No students found matching your search.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredData.map((student) => (
                    <React.Fragment key={student.id}>
                      <TableRow 
                        className="border-border hover:bg-card transition-all cursor-pointer group"
                        onClick={() => { setSelectedStudentForModal(student); setExpandedTestDetail(null); }}
                      >
                        <TableCell className="pl-6" onClick={(e) => toggleStudent(student.id, e)}>
                          <input type="checkbox" checked={selectedStudents.has(student.id)} readOnly className="w-4 h-4 rounded border-zinc-500 bg-accent accent-primary cursor-pointer pointer-events-none" />
                        </TableCell>
                        <TableCell className="font-medium py-5">
                          <div className="flex items-center gap-3">
                            {student.rank === 1 && <div className="w-8 h-8 rounded-full bg-yellow-500/20 text-yellow-500 flex items-center justify-center font-bold border border-yellow-500/30 shadow-[0_0_15px_rgba(250,204,21,0.3)] shrink-0">1</div>}
                            {student.rank === 2 && <div className="w-8 h-8 rounded-full bg-zinc-300/20 text-muted-foreground flex items-center justify-center font-bold border border-zinc-300/30 shrink-0">2</div>}
                            {student.rank === 3 && <div className="w-8 h-8 rounded-full bg-amber-600/20 text-amber-500 flex items-center justify-center font-bold border border-amber-600/30 shrink-0">3</div>}
                            {student.rank > 3 && <div className="w-8 h-8 rounded-full bg-background/40 text-muted-foreground flex items-center justify-center font-semibold shrink-0">{student.rank}</div>}

                            {/* Rank Change Indicator: Showing position before adding the last test and after */}
                            {student.previousRank !== null && student.previousRank !== undefined ? (
                              <div 
                                className="flex flex-col justify-center min-w-[50px]"
                                title={
                                  selectedTestFilter === 'all'
                                    ? `Before ${lastTestName || 'last test'}: #${student.previousRank} → Current: #${student.rank} (${student.rankChange! > 0 ? `+${student.rankChange}` : student.rankChange})`
                                    : `Overall: #${student.previousRank} → In ${selectedTestFilter}: #${student.rank} (${student.rankChange! > 0 ? `+${student.rankChange}` : student.rankChange})`
                                }
                              >
                                {student.rankChange! > 0 && (
                                  <div className="flex items-center gap-0.5 text-emerald-400 font-black text-xs">
                                    <ArrowUp className="w-3.5 h-3.5 stroke-[3]" />
                                    <span>+{student.rankChange}</span>
                                  </div>
                                )}
                                {student.rankChange! < 0 && (
                                  <div className="flex items-center gap-0.5 text-rose-500 font-black text-xs">
                                    <ArrowDown className="w-3.5 h-3.5 stroke-[3]" />
                                    <span>{student.rankChange}</span>
                                  </div>
                                )}
                                {student.rankChange === 0 && (
                                  <div className="flex items-center gap-0.5 text-zinc-500 font-bold text-xs">
                                    <Minus className="w-3.5 h-3.5" />
                                    <span>0</span>
                                  </div>
                                )}
                                <span className="text-[10px] text-muted-foreground/80 whitespace-nowrap leading-tight mt-0.5">
                                  {selectedTestFilter === 'all' ? `was #${student.previousRank}` : `ovr #${student.previousRank}`}
                                </span>
                              </div>
                            ) : (
                              <span className="text-[10px] text-muted-foreground font-mono px-1.5 py-0.5 rounded bg-muted/40">
                                New
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="py-5">
                          <div className="flex items-center gap-4">
                            <div className="w-6 h-6 rounded-full bg-accent/50 flex items-center justify-center group-hover:bg-primary/20 transition-colors border border-border shrink-0">
                              {selectedStudentForModal?.id === student.id ? (
                                <ChevronDown className="w-4 h-4 text-primary" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                              )}
                            </div>
                            <div className="flex flex-col gap-1">
                              <span className="font-bold text-foreground text-base tracking-wide">{student.name}</span>
                              {student.badges && student.badges.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {student.badges.map(badge => (
                                    <Badge key={badge.id} variant="secondary" className="text-[10px] py-0 px-1.5 h-4 flex items-center gap-1 bg-amber-500/10 text-amber-500 border border-amber-500/20" title={badge.description}>
                                      <span>{badge.icon}</span> {badge.name}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-5">
                          {student.rollNumber ? (
                            <Badge variant="outline" className="text-muted-foreground border-border bg-background/40 font-mono tracking-widest px-3 py-1">
                              {student.rollNumber}
                            </Badge>
                          ) : (
                            <span className="text-zinc-700">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground font-medium py-5">{student.section || '-'}</TableCell>
                        <TableCell className="text-right text-muted-foreground font-medium py-5 tracking-wide">
                          {isCopies ? (
                            selectedTestFilter !== 'all' ? (
                              (() => {
                                const check = student.breakdown.find(b => b.testName === selectedTestFilter) as any
                                if (!check) return <span className="text-muted-foreground text-xs font-mono">Not Checked</span>
                                if (check.statusCode === 'C') {
                                  return <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 font-bold text-xs">Complete</Badge>
                                }
                                if (check.statusCode === 'I') {
                                  return <Badge className="bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/30 font-bold text-xs">Incomplete</Badge>
                                }
                                if (check.statusCode === 'N') {
                                  return <Badge className="bg-purple-500/20 text-purple-600 dark:text-purple-400 border-purple-500/30 font-bold text-xs">Not Brought</Badge>
                                }
                                if (check.statusCode === 'A') {
                                  return <Badge className="bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/30 font-bold text-xs">Absent</Badge>
                                }
                                return <Badge variant="outline" className="text-xs">{check.statusLabel || 'Checked'}</Badge>
                              })()
                            ) : (
                              <span>
                                <span className="text-foreground font-bold">{student.obtained}</span>
                                <span className="text-muted-foreground mx-1">/</span>
                                <span className="text-muted-foreground">{student.total}</span>
                              </span>
                            )
                          ) : (
                            student.isAbsent ? (
                              <span className="text-red-500 font-bold text-xs uppercase bg-red-500/10 px-2 py-1 rounded">Absent</span>
                            ) : (
                              <><span className="text-foreground">{student.obtained}</span> <span className="text-zinc-700">/</span> {student.total}</>
                            )
                          )}
                        </TableCell>
                        <TableCell className="text-right py-5">
                          {isCopies ? (
                            selectedTestFilter !== 'all' ? (
                              (() => {
                                const check = student.breakdown.find(b => b.testName === selectedTestFilter) as any
                                if (!check || check.statusCode !== 'I') return <span className="text-muted-foreground text-xs">-</span>
                                return (
                                  <span className="text-xs font-bold text-rose-500 bg-rose-500/10 px-2 py-1 rounded border border-rose-500/20">
                                    {check.missingChapters || 'Incomplete'}
                                  </span>
                                )
                              })()
                            ) : (
                              <span className="text-primary font-black text-lg drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]">{student.percentage}%</span>
                            )
                          ) : (
                            student.isAbsent ? (
                              <span className="text-red-500 font-bold text-sm">0%</span>
                            ) : (
                              <span className="text-primary font-black text-lg drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]">{student.percentage}%</span>
                            )
                          )}
                        </TableCell>
                        <TableCell className="text-right py-5 pr-6">
                          {getTierBadge(student.percentage, student.isAbsent)}
                        </TableCell>
                      </TableRow>
                    </React.Fragment>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Student Details Popup Modal */}
      <StudentDetailsModal
        student={selectedStudentForModal}
        onClose={() => {
          setSelectedStudentForModal(null)
          setExpandedTestDetail(null)
        }}
        expandedTestDetail={expandedTestDetail}
        setExpandedTestDetail={setExpandedTestDetail}
        isCopies={isCopies}
        getTierBadge={getTierBadge}
      />

      {/* Hidden Consolidated Report for PDF Export */}
      <div style={{ position: 'fixed', top: 0, left: 0, width: '900px', zIndex: -9999, pointerEvents: 'none' }}>
        {reportData && (
          <ConsolidatedReport 
            students={reportData.students}
            uniqueTests={reportData.tableColumns}
            selectedTests={reportData.selectedTests}
            initialBand={reportData.performanceBand}
            reportType="tests"
            theme={reportTheme}
            schoolBranding={schoolBrandingInfo?.school || null}
            classNameLabel={schoolBrandingInfo?.className}
          />
        )}
      </div>

      <ExportReportModal
        open={isReportModalOpen}
        onOpenChange={setIsReportModalOpen}
        selectedCount={selectedStudents.size}
        modalTests={modalTests}
        reportSelectedTests={reportSelectedTests}
        toggleTestForReport={toggleTestForReport}
        availableSubjects={availableSubjects}
        reportSelectedSubjects={reportSelectedSubjects}
        toggleSubjectForReport={toggleSubjectForReport}
        reportPerformanceBand={reportPerformanceBand}
        setReportPerformanceBand={setReportPerformanceBand}
        reportTheme={reportTheme}
        setReportTheme={setReportTheme}
        isExporting={isExporting}
        isSendingReports={isSendingReports}
        isReadOnly={isReadOnly}
        onExport={handleExport}
        onSendToParents={handleSendReportToParents}
      />
    </div>
  )
}
