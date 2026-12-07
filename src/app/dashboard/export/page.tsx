import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { requireSchoolOrTeacherAccess } from '../auth-utils'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Download } from 'lucide-react'

export const dynamic = 'force-dynamic'

const EXPORTS = [
  { type: 'roster', label: 'Student Roster', description: 'All students with class, roll number, contact details.' },
  { type: 'scores', label: 'Scores', description: 'All test scores with marks, totals, percentages.' },
  { type: 'attendance', label: 'Attendance', description: 'Attendance records by date, class, student.' },
  { type: 'messages', label: 'WhatsApp Messages', description: 'Message queue with status and fallback info.' },
]

export default async function ExportPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const access = await requireSchoolOrTeacherAccess()
  if (!access) redirect('/dashboard')

  return (
    <div className="max-w-4xl mx-auto space-y-6 p-4 md:p-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Data Export</h1>
        <p className="text-muted-foreground mt-1">Download your school data as CSV files.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {EXPORTS.map((e) => (
          <Card key={e.type}>
            <CardHeader>
              <CardTitle>{e.label}</CardTitle>
              <CardDescription>{e.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <a href={`/api/export?type=${e.type}`} download>
                <Button>
                  <Download className="w-4 h-4 mr-2" /> Download CSV
                </Button>
              </a>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
