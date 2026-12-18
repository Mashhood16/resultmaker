'use client'

import React, { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Download, Trophy, Star, Award } from 'lucide-react'
import { toPng } from 'html-to-image'
import { toast } from 'sonner'

interface TopStudent {
  name: string
  percentage: number
  obtained?: number
  total?: number
}

interface TestTopPerformerExportProps {
  testName: string
  className: string
  subjectName?: string
  topStudents: TopStudent[]
  buttonLabel?: React.ReactNode
}

export function TestTopPerformerExport({ testName, className, subjectName, topStudents, buttonLabel }: TestTopPerformerExportProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const certRef = useRef<HTMLDivElement>(null)

  const handleDownload = async () => {
    if (!certRef.current) return
    setIsExporting(true)
    const toastId = toast.loading('Generating top performer graphic...')
    try {
      const dataUrl = await toPng(certRef.current, {
        quality: 1.0,
        pixelRatio: 3,
        backgroundColor: '#09090b',
        style: { transform: 'scale(1)', transformOrigin: 'top left' }
      })
      const link = document.createElement('a')
      const safeTest = (testName || 'Test').replace(/\s+/g, '_')
      const safeClass = (className || 'Class').replace(/\s+/g, '_')
      link.download = `Top_Performer_${safeClass}_${safeTest}.png`
      link.href = dataUrl
      link.click()
      toast.success('Top performer graphic downloaded!', { id: toastId })
    } catch (error: any) {
      toast.error(`Failed to export: ${error.message}`, { id: toastId })
    } finally {
      setIsExporting(false)
    }
  }

  // Top group (tied highest percentage)
  const uniquePercentages = Array.from(new Set(topStudents.map(s => s.percentage))).sort((a, b) => b - a)
  const topPercentage = uniquePercentages[0]
  const topGroup = topStudents.filter(s => s.percentage === topPercentage)
  const displayName = topGroup.map(s => s.name).join(' & ')
  const topMarks = topGroup.length > 0
    ? `${topGroup[0].obtained ?? 0} / ${topGroup[0].total ?? 0}`
    : ''

  let displayClass = className
  let displaySubject = subjectName
  try {
    if (typeof window !== 'undefined') {
      const parts = window.location.pathname.split('/')
      const classIdx = parts.indexOf('leaderboard') + 1
      if (classIdx > 0 && classIdx < parts.length && parts[classIdx]) {
        displayClass = decodeURIComponent(parts[classIdx])
      }
      if (!subjectName && parts[classIdx + 1]) {
        displaySubject = decodeURIComponent(parts[classIdx + 1])
      }
    }
  } catch (e) {}

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger>
        <Button variant="outline" className="bg-amber-600/10 text-amber-500 border-amber-500/30 hover:bg-amber-600/20 shadow-sm whitespace-nowrap text-xs sm:text-sm px-2 sm:px-3 py-1.5 sm:py-2">
          {buttonLabel || (
            <>
              <Trophy className="w-4 h-4 mr-2" />
              Export Test Top Performer
            </>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-card border-border shadow-2xl p-4 sm:p-6 md:p-8">
        <DialogHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-border pb-4">
          <DialogTitle className="text-xl sm:text-2xl font-bold">Test Top Performer</DialogTitle>
          <Button onClick={handleDownload} disabled={isExporting} className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg w-full sm:w-auto">
            <Download className="w-4 h-4 mr-2" />
            {isExporting ? 'Saving...' : 'Download Image'}
          </Button>
        </DialogHeader>

        <div className="mt-6 overflow-x-auto pb-4 w-full rounded-xl">
          <div className="w-[800px] mx-auto">
            <div
              ref={certRef}
              className="relative w-[800px] h-[600px] bg-gradient-to-br from-zinc-950 via-[#0a0a0c] to-zinc-950 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col items-center justify-center p-8 shrink-0"
              style={{
                backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(250, 204, 21, 0.15) 0%, transparent 60%), radial-gradient(circle at 50% 100%, rgba(255, 255, 255, 0.05) 0%, transparent 50%)'
              }}
            >
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-transparent via-yellow-500/70 to-transparent"></div>
              <div className="absolute -left-20 -top-20 w-80 h-80 bg-yellow-500/10 rounded-full blur-3xl pointer-events-none"></div>
              <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>

              <div className="flex flex-col items-center text-center z-10 w-full mb-8 mt-4">
                <div className="flex items-center gap-3 mb-3">
                  <Star className="w-8 h-8 text-yellow-500 fill-yellow-500 drop-shadow-[0_0_10px_rgba(234,179,8,0.5)]" />
                  <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-yellow-400 to-yellow-200 tracking-widest uppercase drop-shadow-sm">
                    Top Performer
                  </h2>
                  <Star className="w-8 h-8 text-yellow-500 fill-yellow-500 drop-shadow-[0_0_10px_rgba(234,179,8,0.5)]" />
                </div>
                <h1 className="text-3xl font-black text-yellow-300 mb-4 tracking-tight drop-shadow-lg">{testName}</h1>
                <div className="bg-zinc-900/80 border border-zinc-700/50 rounded-full px-6 py-2 shadow-inner backdrop-blur-sm">
                  <p className="text-xl text-zinc-300 font-bold tracking-wide">
                    <span className="text-white">{displayClass}</span> {displaySubject ? <span className="text-zinc-500 mx-2">•</span> : ''} {displaySubject ? <span className="text-amber-400">{displaySubject}</span> : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-center z-10 w-full px-8 flex-1">
                <div className="bg-[#3a2a10] border-2 border-yellow-400 rounded-3xl p-8 w-full max-w-xl text-center shadow-[0_15px_30px_rgba(234,179,8,0.25)] relative">
                  <Trophy className="absolute -top-10 left-1/2 transform -translate-x-1/2 w-20 h-20 text-yellow-400 drop-shadow-[0_0_18px_rgba(234,179,8,0.75)] fill-yellow-400/20" />
                  <div className="text-4xl font-black text-white truncate px-2 mt-6 drop-shadow-md">{displayName}</div>
                  <div className="flex items-center justify-center gap-4 mt-4 bg-black/40 rounded-xl py-2 px-6">
                    <span className="text-zinc-200 font-bold text-2xl">{topMarks}</span>
                    <span className="text-zinc-600 text-2xl font-light">|</span>
                    <span className="text-yellow-300 font-black text-3xl">{topPercentage}%</span>
                  </div>
                </div>
              </div>

              <div className="absolute bottom-5 right-8 flex items-center gap-2 opacity-60">
                <Star className="w-4 h-4 text-zinc-500" />
                <span className="text-zinc-500 text-[10px] font-black tracking-[0.3em] uppercase">
                  Official Merit Certificate
                </span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
