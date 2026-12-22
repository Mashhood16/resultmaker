export type StudentBreakdownItem = {
  testName: string
  testDate?: string | Date | null
  obtained: number
  total: number
  percentage: number
  isAbsent: boolean
  classAverage?: number
  annotatedImage?: string | null
  feedback?: string | null
  answers?: string | null
  questionMarks?: string[] | null
  statusCode?: string
  statusLabel?: string
  subjectName?: string
  missingChapters?: string
  missingCount?: number
  fullDescription?: string
}

export type StudentScore = {
  id: string
  rank: number
  overallRank?: number | null
  previousRank?: number | null
  rankChange?: number | null
  name: string
  rollNumber: string | null
  section: string | null
  badges?: Array<{ id: string; name: string; icon: string; description: string }>
  obtained: number
  total: number
  percentage: number
  isAbsent: boolean
  breakdown: StudentBreakdownItem[]
  copySummary?: {
    complete: number
    incomplete: number
    notBrought: number
    absent: number
    totalMissingChapters: number
  }
}

export interface LeaderboardViewProps {
  initialData: StudentScore[]
  classId: string
  className?: string
  availableSubjects: { id: string; name: string }[]
  lastTestName?: string | null
  allClassTests?: string[]
  isReadOnly?: boolean
  isCopies?: boolean
  selectedSubjectName?: string
  isOverallView?: boolean
}
