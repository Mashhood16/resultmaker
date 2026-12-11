import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Data Deletion Request - CendroClass', description: 'Request deletion of student or school data.' }
import { Button } from '@/components/ui/button'
import { Home } from 'lucide-react'

export default function DataDeletionPage() {
  return (
    <main className="min-h-screen bg-background text-foreground p-6 md:p-12">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Data Deletion Request</h1>
          <Link href="/">
            <Button variant="outline" size="sm"><Home className="w-4 h-4 mr-2" />Home</Button>
          </Link>
        </div>
        <section className="space-y-3 text-muted-foreground">
          <p>To request deletion of a student or school data, the school administrator should contact support with the school username and the student roll number(s).</p>
          <p>Deletion removes student records, scores, attendance, and queued messages for that student. Schools can also delete individual students from the Student Roster.</p>
          <p>For full school deletion, contact support; this removes all classes, students, scores, and related records.</p>
        </section>
      </div>
    </main>
  )
}
