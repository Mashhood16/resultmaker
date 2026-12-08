import React from 'react'
import { LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from 'recharts'
import { ReportCardStudent } from './report-card'

// High-resolution inline SVG sparkline for individual student trends in the table
function StudentSparkline({
  student,
  tests,
  isLight = false,
}: {
  student: ReportCardStudent
  tests: string[]
  isLight?: boolean
}) {
  const records = tests.map(testName => {
    const rec = (student.testBreakdown && student.testBreakdown.length > 0)
      ? student.testBreakdown.find(t => t.testName === testName)
      : student.breakdown.find(t => t.testName === testName)
    return {
      testName,
      percentage: rec && !rec.isAbsent ? rec.percentage : 0,
      isAbsent: rec ? rec.isAbsent : false,
      hasData: Boolean(rec)
    }
  })

  const width = 96
  const height = 28
  const padX = 6
  const padY = 5
  const usableW = width - padX * 2
  const usableH = height - padY * 2

  const validScores = records.filter(r => r.hasData && !r.isAbsent).map(r => r.percentage)
  const isUp = validScores.length >= 2 && validScores[validScores.length - 1] > validScores[0]
  const isDown = validScores.length >= 2 && validScores[validScores.length - 1] < validScores[0]
  const strokeColor = isUp ? '#10b981' : isDown ? '#f43f5e' : '#38bdf8'

  if (records.length < 2) {
    const singlePct = validScores.length > 0 ? validScores[0] : 0
    const cy = (height - padY) - (singlePct / 100) * usableH
    return (
      <div className="w-[96px] h-[28px] flex items-center justify-center mx-auto">
        <svg width={width} height={height} className="overflow-visible">
          <line x1={padX} y1={height / 2} x2={width - padX} y2={height / 2} stroke={isLight ? '#cbd5e1' : '#27272a'} strokeDasharray="3 3" strokeWidth="1" />
          <circle cx={width / 2} cy={cy} r="3.5" fill={strokeColor} stroke={isLight ? '#ffffff' : '#09090b'} strokeWidth="1.5" />
        </svg>
      </div>
    )
  }

  const points = records.map((r, i) => {
    const x = padX + (i / (records.length - 1)) * usableW
    const clampedScore = Math.max(0, Math.min(100, r.percentage))
    const y = (height - padY) - (clampedScore / 100) * usableH
    return { x, y, isAbsent: r.isAbsent, hasData: r.hasData, score: r.percentage }
  })

  const pathD = points.reduce((acc, pt, i) => {
    return i === 0 ? `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}` : `${acc} L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
  }, '')

  const areaD = `${pathD} L ${points[points.length - 1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`
  const gradientId = `sparkline-grad-${student.id.replace(/[^a-zA-Z0-9]/g, '_')}`

  return (
    <div className="w-[96px] h-[28px] flex items-center justify-center mx-auto shrink-0">
      <svg width={width} height={height} className="overflow-visible">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity={isLight ? '0.45' : '0.35'} />
            <stop offset="100%" stopColor={strokeColor} stopOpacity={isLight ? '0.05' : '0.0'} />
          </linearGradient>
        </defs>

        {/* 50% dashed baseline reference */}
        <line 
          x1={padX} 
          y1={height / 2} 
          x2={width - padX} 
          y2={height / 2} 
          stroke={isLight ? '#cbd5e1' : '#27272a'} 
          strokeDasharray="2 2" 
          strokeWidth="1" 
        />

        {/* Gradient fill under line */}
        <path d={areaD} fill={`url(#${gradientId})`} />

        {/* Trend line */}
        <path 
          d={pathD} 
          fill="none" 
          stroke={strokeColor} 
          strokeWidth="2.5" 
          strokeLinecap="round" 
          strokeLinejoin="round" 
        />

        {/* Points */}
        {points.map((pt, i) => (
          <circle 
            key={i} 
            cx={pt.x.toFixed(1)} 
            cy={pt.y.toFixed(1)} 
            r={pt.isAbsent ? 2.5 : 3} 
            fill={pt.isAbsent ? '#ef4444' : strokeColor} 
            stroke={isLight ? '#ffffff' : '#09090b'} 
            strokeWidth="1.5" 
          />
        ))}
      </svg>
    </div>
  )
}

export interface SchoolReportBranding {
  name: string
  logoUrl?: string | null
  primaryColor?: string | null
  tagline?: string | null
}

export function ConsolidatedReport({ 
  students: initialStudents, 
  uniqueTests, 
  selectedTests,
  reportType = 'tests',
  initialBand = 'all',
  theme = 'dark',
  schoolBranding = null,
  classNameLabel
}: { 
  students: ReportCardStudent[], 
  uniqueTests: string[], 
  selectedTests?: string[],
  reportType?: 'tests' | 'subjects',
  initialBand?: 'all' | 'top' | 'mid' | 'low',
  theme?: 'dark' | 'light',
  schoolBranding?: SchoolReportBranding | null,
  classNameLabel?: string
}) {
  const isLight = theme === 'light'
  const accentColor = schoolBranding?.primaryColor || '#4f46e5'
  const thCls = isLight ? 'text-slate-700' : 'text-muted-foreground'
  const borderCls = isLight ? 'border-slate-200' : 'border-border'
  const rowCls = isLight
    ? 'border-b border-slate-200 last:border-0 bg-white'
    : 'hover:bg-card transition-colors border-b border-border last:border-0 bg-transparent'
  const fgCls = isLight ? 'text-slate-900' : 'text-foreground'
  const mutedCls = isLight ? 'text-slate-600' : 'text-muted-foreground'
  const chipCls = isLight
    ? 'bg-slate-100 border-slate-300 text-slate-800'
    : 'bg-card/80 border-border text-muted-foreground'
  const legendCardCls = isLight
    ? 'bg-slate-50 border-slate-200'
    : 'bg-card/60 border-border'
  const scorePrimaryCls = isLight ? 'text-indigo-700' : 'text-primary'
  const chartGridStroke = isLight ? '#e2e8f0' : '#ffffff10'
  const chartTickFill = isLight ? '#334155' : '#a1a1aa'
  const barLabelFill = isLight ? '#0f172a' : '#e4e4e7'
  const selectedPerformanceBand = initialBand

  // Ensure students are strictly sorted by overall percentage (highest to lowest) 
  // so the Legend and color mappings match the exact rank order.
  const students = [...initialStudents].sort((a, b) => {
    if (a.rank && b.rank && a.rank !== b.rank) return a.rank - b.rank
    return b.percentage - a.percentage
  })

  // Graph 1 Data: Total Scores Comparison across all tests
  const totalScoreChartData = students.map((student, idx) => ({
    id: student.id,
    name: student.name,
    score: student.percentage,
    obtained: student.obtained,
    total: student.total,
    rank: student.rank || idx + 1,
    isAbsent: student.isAbsent
  }))

  // Helper to calculate student trajectory from first test to last test
  const getStudentTrajectory = (student: ReportCardStudent) => {
    const list = (student.testBreakdown && student.testBreakdown.length > 0)
      ? student.testBreakdown
      : student.breakdown
    
    const validScores = list.filter(t => !t.isAbsent)
    if (validScores.length < 2) return null
    
    const firstScore = validScores[0].percentage
    const lastScore = validScores[validScores.length - 1].percentage
    const diff = Number((lastScore - firstScore).toFixed(1))
    return diff
  }

  // Performance Band Counts & Filter
  const bandCounts = React.useMemo(() => ({
    all: students.length,
    top: students.filter(s => s.percentage >= 70).length,
    mid: students.filter(s => s.percentage >= 40 && s.percentage < 70).length,
    low: students.filter(s => s.percentage < 40).length,
  }), [students])

  const visibleStudents = React.useMemo(() => {
    if (selectedPerformanceBand === 'top') {
      return students.filter(s => s.percentage >= 70)
    }
    if (selectedPerformanceBand === 'mid') {
      return students.filter(s => s.percentage >= 40 && s.percentage < 70)
    }
    if (selectedPerformanceBand === 'low') {
      return students.filter(s => s.percentage < 40)
    }
    return students
  }, [students, selectedPerformanceBand])

  // Graph 2 Data: Comparative trend between all tests selected + Class Average & Tier Benchmarks
  const testsForTrend = (selectedTests && selectedTests.length > 0) ? selectedTests : uniqueTests

  const trendChartData = testsForTrend.map(testName => {
    const dataPoint: any = { name: testName }

    // Calculate Class Average across all present students in the entire class for this test
    const presentScores = students
      .map(s => {
        const rec = (s.testBreakdown || s.breakdown).find(t => t.testName === testName)
        return rec && !rec.isAbsent ? rec.percentage : null
      })
      .filter((p): p is number => p !== null)

    const classAverage = presentScores.length > 0
      ? Number((presentScores.reduce((a, b) => a + b, 0) / presentScores.length).toFixed(1))
      : null

    dataPoint['class_average'] = classAverage

    // Top Tier Average (overall percentage >= 70%)
    const topScores = students
      .filter(s => s.percentage >= 70)
      .map(s => {
        const rec = (s.testBreakdown || s.breakdown).find(t => t.testName === testName)
        return rec && !rec.isAbsent ? rec.percentage : null
      })
      .filter((p): p is number => p !== null)
    dataPoint['top_tier_avg'] = topScores.length > 0
      ? Number((topScores.reduce((a, b) => a + b, 0) / topScores.length).toFixed(1))
      : null

    // Middle Tier Average (overall percentage 40-69%)
    const midScores = students
      .filter(s => s.percentage >= 40 && s.percentage < 70)
      .map(s => {
        const rec = (s.testBreakdown || s.breakdown).find(t => t.testName === testName)
        return rec && !rec.isAbsent ? rec.percentage : null
      })
      .filter((p): p is number => p !== null)
    dataPoint['mid_tier_avg'] = midScores.length > 0
      ? Number((midScores.reduce((a, b) => a + b, 0) / midScores.length).toFixed(1))
      : null

    // Needs Support Average (< 40%)
    const lowScores = students
      .filter(s => s.percentage < 40)
      .map(s => {
        const rec = (s.testBreakdown || s.breakdown).find(t => t.testName === testName)
        return rec && !rec.isAbsent ? rec.percentage : null
      })
      .filter((p): p is number => p !== null)
    dataPoint['low_tier_avg'] = lowScores.length > 0
      ? Number((lowScores.reduce((a, b) => a + b, 0) / lowScores.length).toFixed(1))
      : null

    students.forEach(student => {
      const testRecord = (student.testBreakdown || student.breakdown).find(t => t.testName === testName)
      if (testRecord) {
        if (testRecord.isAbsent) {
          dataPoint[student.id] = 0
          dataPoint[`${student.id}_isAbsent`] = true
        } else {
          dataPoint[student.id] = testRecord.percentage
          dataPoint[`${student.id}_isAbsent`] = false
        }
      } else {
        dataPoint[student.id] = null
        dataPoint[`${student.id}_isAbsent`] = false
      }
    })
    return dataPoint
  })

  const getStudentColor = (index: number, total: number) => {
    // Generate distinct hues distributed across the 360 degree color wheel
    // This creates a beautiful rainbow gradient mapped exactly to their rank!
    const hue = (index * (360 / Math.max(total, 1))) % 360
    return `hsl(${hue}, 90%, 65%)` 
  }

  return (
    <div id="consolidated-report" className={`${isLight ? 'bg-white text-slate-900' : 'bg-card text-foreground'} p-8 relative font-sans w-[900px] mx-auto overflow-hidden`}>
      {/* Background Glows (dark mode only) */}
      {!isLight && (
        <>
          <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-primary/10 blur-[150px] rounded-full pointer-events-none"></div>
          <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-blue-500/10 blur-[150px] rounded-full pointer-events-none"></div>
        </>
      )}

      {/* Table Section */}
      <div id="report-table-section" className={`mb-12 relative z-10 rounded-xl p-5 ${isLight ? 'bg-white border border-slate-300' : 'bg-background/40 backdrop-blur-2xl border border-border shadow-2xl'}`}>
        {/* School Branding + Header */}
        <div className={`mb-6 pb-5 border-b ${isLight ? 'border-slate-200' : 'border-border'}`}>
          {schoolBranding && (
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-black text-xl shrink-0 overflow-hidden"
                  style={{ backgroundColor: schoolBranding.logoUrl ? 'transparent' : accentColor }}
                >
                  {schoolBranding.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={schoolBranding.logoUrl} alt={schoolBranding.name} className="w-full h-full object-cover" />
                  ) : (
                    schoolBranding.name.slice(0, 1).toUpperCase()
                  )}
                </div>
                <div>
                  <div className={`text-xl font-black tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    {schoolBranding.name}
                  </div>
                  {schoolBranding.tagline && (
                    <div className={`text-xs font-medium ${isLight ? 'text-slate-500' : 'text-muted-foreground'}`}>
                      {schoolBranding.tagline}
                    </div>
                  )}
                </div>
              </div>
              <div className={`text-right text-xs ${isLight ? 'text-slate-500' : 'text-muted-foreground'}`}>
                {classNameLabel && <div className={`font-bold text-sm ${isLight ? 'text-slate-800' : 'text-foreground'}`}>{classNameLabel}</div>}
                <div>{new Date().toLocaleDateString('en-GB')}</div>
              </div>
            </div>
          )}

          <div className="text-center pt-1">
            <h1
              className={`text-3xl font-black tracking-tight mb-1 uppercase ${
                isLight || schoolBranding?.primaryColor
                  ? ''
                  : 'bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400 drop-shadow-sm'
              }`}
              style={isLight || schoolBranding?.primaryColor ? { color: accentColor } : undefined}
            >
              Class Performance Report
            </h1>
            <h2 className={`text-sm font-bold tracking-widest uppercase ${isLight ? 'text-slate-500' : 'text-muted-foreground'}`}>
              Consolidated Result & Comparative Analysis
            </h2>
          </div>
        </div>

        <div className={`overflow-hidden rounded-xl border ${isLight ? 'border-slate-300' : 'border-border'}`}>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={isLight ? 'bg-slate-100 border-b border-slate-300' : 'bg-card border-b border-border'}>
                <th className={`py-4 px-2 font-black ${thCls} uppercase tracking-widest text-xs text-center w-[45px]`}>Rank</th>
                <th className={`py-4 px-3 font-black ${thCls} uppercase tracking-widest text-xs`}>Student Name</th>
                <th className={`py-4 px-2 font-black ${thCls} uppercase tracking-widest text-xs text-center whitespace-nowrap min-w-[65px]`}>Roll No.</th>
                <th className={`py-4 px-2 font-black ${thCls} uppercase tracking-widest text-xs text-center whitespace-nowrap min-w-[100px]`}>Trend</th>
                <th className={`py-4 px-3 font-black ${thCls} uppercase tracking-widest text-xs text-center border-r ${borderCls}`}>Score</th>
                {uniqueTests.map(test => (
                  <th key={test} className={`py-4 px-2 font-black ${thCls} uppercase tracking-widest text-xs text-center`}>{test}</th>
                ))}
                <th className={`py-4 px-3 font-black ${thCls} uppercase tracking-widest text-xs text-center border-l ${borderCls} whitespace-nowrap min-w-[130px]`}>Trajectory</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student, i) => (
                <tr key={student.id} className={rowCls}>
                  <td className={`py-3 px-2 font-black ${mutedCls} text-center text-lg`}>
                    {student.rank === 1 && <span className={isLight ? 'text-amber-600' : 'text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]'}>1</span>}
                    {student.rank === 2 && <span className={isLight ? 'text-slate-600' : 'text-muted-foreground drop-shadow-[0_0_8px_rgba(212,212,216,0.5)]'}>2</span>}
                    {student.rank === 3 && <span className="text-amber-700">3</span>}
                    {student.rank > 3 && student.rank}
                  </td>
                  <td className={`py-3 px-3 font-bold ${fgCls} text-sm`}>
                    {student.name}
                  </td>
                  <td className="py-3 px-2 text-center whitespace-nowrap min-w-[65px]">
                    <span className={`font-bold text-xs border px-2 py-0.5 rounded ${chipCls}`}>
                      {student.rollNumber || '—'}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-center whitespace-nowrap min-w-[100px]">
                    <StudentSparkline student={student} tests={testsForTrend} isLight={isLight} />
                  </td>
                  <td className={`py-3 px-3 text-center border-r ${borderCls}`}>
                    {student.percentage > 0 ? (
                      <span className={`font-black ${scorePrimaryCls} text-sm`}>{student.percentage}%</span>
                    ) : (
                      <span className={`font-black ${isLight ? 'text-slate-400' : 'text-zinc-600'} text-sm`}>0%</span>
                    )}
                  </td>
                  {uniqueTests.map(testName => {
                    const test = student.breakdown.find(t => t.testName === testName)
                    return (
                      <td key={testName} className="py-3 px-2 text-center">
                        {!test ? (
                          <span className={`${isLight ? 'text-slate-400' : 'text-zinc-700'} font-medium text-xs`}>-</span>
                        ) : test.isAbsent ? (
                          <span className="text-red-600 font-bold text-[10px] tracking-widest uppercase bg-red-500/10 px-2 py-1 rounded">Absent</span>
                        ) : (
                          <span className={`font-bold ${mutedCls} text-sm`}>{test.percentage}%</span>
                        )}
                      </td>
                    )
                  })}
                  <td className={`py-3 px-3 text-center border-l ${borderCls} whitespace-nowrap min-w-[130px]`}>
                    {(() => {
                      const diff = getStudentTrajectory(student)
                      if (diff === null) {
                        return <span className="text-zinc-600 font-medium text-xs">—</span>
                      }
                      if (diff > 0) {
                        return (
                          <span className="inline-flex flex-nowrap items-center justify-center text-emerald-400 font-black text-xs bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full shadow-sm whitespace-nowrap shrink-0">
                            {`▲\u00A0+${diff}%`}
                          </span>
                        )
                      }
                      if (diff < 0) {
                        return (
                          <span className="inline-flex flex-nowrap items-center justify-center text-rose-400 font-black text-xs bg-rose-500/10 border border-rose-500/20 px-3 py-1 rounded-full shadow-sm whitespace-nowrap shrink-0">
                            {`▼\u00A0${diff}%`}
                          </span>
                        )
                      }
                      return (
                        <span className="inline-flex flex-nowrap items-center justify-center text-zinc-400 font-black text-xs bg-zinc-500/10 border border-zinc-500/20 px-3 py-1 rounded-full whitespace-nowrap shrink-0">
                          {`●\u00A00.0%`}
                        </span>
                      )
                    })()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Chart Section: 2 Graphs */}
      {students.length > 0 && (
        <div className="flex flex-col gap-8">
          {/* Graph 1: Total Scores Comparison in All Tests */}
          <div id="report-bar-chart" className={`relative z-10 rounded-xl p-6 ${isLight ? 'bg-white border border-slate-300' : 'bg-background/40 backdrop-blur-2xl border border-border shadow-2xl'}`}>
            <h3 className={`text-xl font-black ${mutedCls} uppercase tracking-widest mb-6 text-center flex items-center justify-center gap-4`}>
              <span className="w-12 h-1 bg-gradient-to-r from-transparent to-purple-500/50 rounded-full"></span>
              Total Score Comparison (All Tests)
              <span className="w-12 h-1 bg-gradient-to-l from-transparent to-emerald-500/50 rounded-full"></span>
            </h3>
            <div className="w-full h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={totalScoreChartData} margin={{ top: 25, right: 30, bottom: 50, left: 10 }}>
                  <CartesianGrid stroke={chartGridStroke} strokeDasharray="5 5" vertical={false} />
                  <XAxis 
                    dataKey="name" 
                    stroke="#71717a" 
                    tick={{ fill: chartTickFill, fontSize: students.length > 15 ? 10 : 12, fontWeight: 'bold' }} 
                    angle={-35}
                    textAnchor="end"
                    interval={0}
                    height={60}
                    axisLine={false} 
                    tickLine={false} 
                  />
                  <YAxis 
                    stroke="#71717a" 
                    tick={{ fill: chartTickFill, fontSize: 14, fontWeight: 'bold' }} 
                    axisLine={false} 
                    tickLine={false} 
                    domain={[0, 100]} 
                    tickFormatter={(val) => `${val}%`}
                  />
                  <Tooltip 
                    cursor={{ fill: '#ffffff08' }}
                    contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '16px', color: '#fff', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.5)', padding: '16px' }}
                    formatter={((val: number, name: string, item: any) => [
                      item.payload.total > 0
                        ? `${val}% (${item.payload.obtained} / ${item.payload.total} marks)`
                        : `${val}%`,
                      `Total Score (#${item.payload.rank})`
                    ]) as any}
                  />
                  <Bar 
                    dataKey="score" 
                    radius={[8, 8, 0, 0]}
                    barSize={Math.max(14, Math.min(48, Math.floor(700 / Math.max(students.length, 1))))}
                    isAnimationActive={false}
                  >
                    <LabelList 
                      dataKey="score" 
                      position="top" 
                      formatter={((val: number) => `${val}%`) as any} 
                      fill={barLabelFill} 
                      fontSize={students.length > 15 ? 9 : 11} 
                      fontWeight="black" 
                    />
                    {totalScoreChartData.map((entry, index) => (
                      <Cell key={`cell-${entry.id}`} fill={getStudentColor(index, students.length)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            {/* Legend showing students in rank order with their total scores */}
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-3 mt-4 px-4">
              {students.map((student, idx) => (
                <div key={student.id} className="flex items-center gap-2">
                  <div className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: getStudentColor(idx, students.length) }}></div>
                  <span className={`${mutedCls} font-bold text-xs tracking-wide`}>
                    #{student.rank} {student.name} <span className={`${scorePrimaryCls} font-black`}>({student.percentage}%)</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Graph 2: Comparative Trend Across All Tests Selected */}
          <div id="report-line-chart" className={`relative z-10 rounded-xl p-6 mt-4 ${isLight ? 'bg-white border border-slate-300' : 'bg-background/40 backdrop-blur-2xl border border-border shadow-2xl'}`}>
            <h3 className={`text-xl font-black ${mutedCls} uppercase tracking-widest mb-3 text-center flex items-center justify-center gap-4`}>
              <span className="w-12 h-1 bg-gradient-to-r from-transparent to-amber-500/50 rounded-full"></span>
              Comparative Performance Trend (All Tests)
              <span className="w-12 h-1 bg-gradient-to-l from-transparent to-rose-500/50 rounded-full"></span>
            </h3>

            {/* Static Cohort & Benchmark Indicator Header */}
            <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
              <div className={`flex items-center gap-2 border px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm ${chipCls}`}>
                <span>Cohort:</span>
                <span className={`${fgCls} font-black`}>
                  {selectedPerformanceBand === 'top'
                    ? `Top Tier (≥ 70%) • ${visibleStudents.length} of ${students.length} Students`
                    : selectedPerformanceBand === 'mid'
                    ? `Middle Range (40% - 69%) • ${visibleStudents.length} of ${students.length} Students`
                    : selectedPerformanceBand === 'low'
                    ? `Needs Support (< 40%) • ${visibleStudents.length} of ${students.length} Students`
                    : `All Students • ${visibleStudents.length} Total`}
                </span>
              </div>
              <div className={`flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 px-3.5 py-1.5 rounded-full text-xs font-bold ${isLight ? 'text-amber-700' : 'text-amber-300'} uppercase tracking-wider shadow-sm`}>
                <span className="w-4 h-0 border-t-2 border-dashed border-amber-500 inline-block"></span>
                <span>Benchmark: Class Average</span>
              </div>
            </div>

            <div className="w-full h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendChartData} margin={{ top: 25, right: 30, bottom: 20, left: 10 }}>
                  <CartesianGrid stroke={chartGridStroke} strokeDasharray="5 5" vertical={false} />
                  <XAxis 
                    dataKey="name" 
                    stroke="#71717a" 
                    tick={{ fill: chartTickFill, fontSize: 14, fontWeight: 'bold' }} 
                    axisLine={false} 
                    tickLine={false} 
                    interval={0}
                  />
                  <YAxis 
                    stroke="#71717a" 
                    tick={{ fill: chartTickFill, fontSize: 14, fontWeight: 'bold' }} 
                    axisLine={false} 
                    tickLine={false} 
                    domain={[0, 100]} 
                    tickFormatter={(val) => `${val}%`}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '16px', color: '#fff', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.5)', padding: '16px' }}
                    itemStyle={{ fontWeight: 'bold', fontSize: '14px', padding: '4px 0' }}
                    formatter={((val: number, name: string, item: any) => {
                      if (name === 'Class Average') {
                        return [`${val}% (Benchmark)`, 'Class Average']
                      }
                      if (name === 'Top Tier (≥ 70%)') {
                        return [`${val}%`, 'Top Tier Average']
                      }
                      if (name === 'Middle Range (40-69%)') {
                        return [`${val}%`, 'Middle Range Average']
                      }
                      if (name === 'Needs Support (< 40%)') {
                        return [`${val}%`, 'Needs Support Average']
                      }
                      const studentId = item.dataKey
                      const isAbsent = item.payload?.[`${studentId}_isAbsent`]
                      if (isAbsent) {
                        return ['Absent (0%)', name]
                      }
                      return [`${val}%`, name]
                    }) as any}
                  />

                  {/* Class Average Benchmark Line */}
                  <Line 
                    key="class_average"
                    type="monotone" 
                    dataKey="class_average" 
                    name="Class Average" 
                    stroke="#f59e0b" 
                    strokeWidth={3.5} 
                    strokeDasharray="6 6"
                    dot={{ fill: '#f59e0b', r: 5, strokeWidth: 2, stroke: '#ffffff' }} 
                    activeDot={{ r: 8, fill: '#f59e0b', stroke: '#ffffff', strokeWidth: 2 }} 
                    connectNulls
                    isAnimationActive={false}
                  />

                  {/* Macro Tier Lines if All Students (eliminates 25 overlapping spaghetti lines) */}
                  {selectedPerformanceBand === 'all' ? (
                    <>
                      <Line 
                        key="top_tier_avg"
                        type="monotone" 
                        dataKey="top_tier_avg" 
                        name="Top Tier (≥ 70%)" 
                        stroke="#10b981" 
                        strokeWidth={2.5} 
                        dot={{ fill: '#10b981', r: 4, strokeWidth: 1.5, stroke: isLight ? '#ffffff' : '#09090b' }} 
                        connectNulls
                        isAnimationActive={false}
                      />
                      <Line 
                        key="mid_tier_avg"
                        type="monotone" 
                        dataKey="mid_tier_avg" 
                        name="Middle Range (40-69%)" 
                        stroke="#38bdf8" 
                        strokeWidth={2.5} 
                        dot={{ fill: '#38bdf8', r: 4, strokeWidth: 1.5, stroke: isLight ? '#ffffff' : '#09090b' }} 
                        connectNulls
                        isAnimationActive={false}
                      />
                      <Line 
                        key="low_tier_avg"
                        type="monotone" 
                        dataKey="low_tier_avg" 
                        name="Needs Support (< 40%)" 
                        stroke="#f43f5e" 
                        strokeWidth={2.5} 
                        dot={{ fill: '#f43f5e', r: 4, strokeWidth: 1.5, stroke: isLight ? '#ffffff' : '#09090b' }} 
                        connectNulls
                        isAnimationActive={false}
                      />
                    </>
                  ) : (
                    /* Cohort-filtered: render individual student lines for this cohort (only 5-8 lines, very clean) */
                    visibleStudents.map((student) => {
                      const originalIdx = students.findIndex(s => s.id === student.id)
                      const color = getStudentColor(originalIdx, students.length)

                      return (
                        <Line 
                          key={student.id}
                          type="monotone" 
                          dataKey={student.id} 
                          name={student.name} 
                          stroke={color} 
                          strokeWidth={2.5} 
                          strokeOpacity={0.85}
                          dot={{ 
                            fill: color, 
                            r: 4, 
                            strokeWidth: 1.5, 
                            stroke: isLight ? '#ffffff' : '#09090b'
                          }} 
                          activeDot={{ r: 8, fill: color, stroke: '#fff', strokeWidth: 2 }} 
                          connectNulls
                          isAnimationActive={false}
                        />
                      )
                    })
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Publication-Grade Static Legend */}
            <div className="flex flex-wrap justify-center items-center gap-2.5 mt-5 px-4">
              {/* Class Average Legend Chip */}
              <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-lg shadow-sm">
                <div className="w-5 h-0 border-t-2 border-dashed border-amber-500 shrink-0"></div>
                <span className={`${isLight ? 'text-amber-700' : 'text-amber-300'} font-black text-xs tracking-wide`}>
                  Class Average (Benchmark)
                </span>
              </div>

              {selectedPerformanceBand === 'all' ? (
                <>
                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border shadow-sm ${legendCardCls}`}>
                    <div className="w-3 h-3 rounded-full shrink-0 bg-emerald-500"></div>
                    <span className={`font-bold text-xs tracking-wide ${fgCls}`}>
                      Top Tier (≥ 70%)
                    </span>
                    <span className="text-emerald-600 font-black text-xs">
                      • {bandCounts.top} Students
                    </span>
                  </div>
                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border shadow-sm ${legendCardCls}`}>
                    <div className="w-3 h-3 rounded-full shrink-0 bg-sky-500"></div>
                    <span className={`font-bold text-xs tracking-wide ${fgCls}`}>
                      Middle Range (40-69%)
                    </span>
                    <span className="text-sky-600 font-black text-xs">
                      • {bandCounts.mid} Students
                    </span>
                  </div>
                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border shadow-sm ${legendCardCls}`}>
                    <div className="w-3 h-3 rounded-full shrink-0 bg-rose-500"></div>
                    <span className={`font-bold text-xs tracking-wide ${fgCls}`}>
                      Needs Support (&lt; 40%)
                    </span>
                    <span className="text-rose-600 font-black text-xs">
                      • {bandCounts.low} Students
                    </span>
                  </div>
                </>
              ) : (
                visibleStudents.map((student) => {
                  const originalIdx = students.findIndex(s => s.id === student.id)
                  const color = getStudentColor(originalIdx, students.length)
                  const diff = getStudentTrajectory(student)

                  return (
                    <div 
                      key={student.id} 
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border shadow-sm ${legendCardCls}`}
                    >
                      <div 
                        className="w-3 h-3 rounded-full shrink-0" 
                        style={{ backgroundColor: color }}
                      ></div>
                      <span className={`font-bold text-xs tracking-wide ${fgCls}`}>
                        #{student.rank} {student.name}
                      </span>
                      {student.rollNumber && (
                        <span className={`${mutedCls} text-[11px] font-bold`}>
                          ({student.rollNumber})
                        </span>
                      )}
                      <span className={`${scorePrimaryCls} font-black text-xs`}>
                        ({student.percentage}%)
                      </span>
                      {diff !== null && (
                        <span className={`text-[10px] font-black px-1.5 py-0.5 rounded whitespace-nowrap ${
                          diff > 0 
                            ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20' 
                            : diff < 0 
                            ? 'text-rose-400 bg-rose-500/10 border border-rose-500/20' 
                            : 'text-zinc-400 bg-card border border-border'
                        }`}>
                          {diff > 0 ? `▲\u00A0+${diff}%` : diff < 0 ? `▼\u00A0${diff}%` : `●\u00A00.0%`}
                        </span>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className={`mt-16 pt-6 border-t relative z-10 flex items-end justify-between text-xs ${isLight ? 'border-slate-300 text-slate-500' : 'border-border text-zinc-500'}`}>
        <div>
          <div className="font-bold uppercase tracking-wider">Generated on {new Date().toLocaleDateString('en-GB')}</div>
          {schoolBranding?.name && <div className="mt-0.5">{schoolBranding.name}</div>}
        </div>
        <div className="text-right">
          <div className={`w-44 border-b mb-1.5 ${isLight ? 'border-slate-400' : 'border-zinc-700'}`}></div>
          <div className="font-bold uppercase tracking-wider">Teacher / Principal Signature</div>
        </div>
      </div>
    </div>
  )
}
