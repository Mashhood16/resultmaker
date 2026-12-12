import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Data Deletion Request - CendroClass', description: 'Request deletion of student or school data.' }
import { Button } from '@/components/ui/button'
import { Home, Trash2 } from 'lucide-react'

const CONTACT_EMAIL = 'hello@example.com'

export default function DataDeletionPage() {
  return (
    <main className="min-h-screen bg-background text-foreground p-6 md:p-12">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center justify-center">
              <Trash2 className="w-5 h-5 text-destructive" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Data Deletion Request</h1>
              <p className="text-xs text-muted-foreground">Last updated: December 2026</p>
            </div>
          </div>
          <Link href="/">
            <Button variant="outline" size="sm"><Home className="w-4 h-4 mr-2" />Home</Button>
          </Link>
        </div>

        <section className="space-y-6 text-muted-foreground leading-relaxed">
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-2">Student deletion</h2>
            <p>To request deletion of a student or school data, the school administrator should contact support with the school username and the student roll number(s).</p>
            <p>Deletion removes student records, scores, attendance, and queued messages for that student. Schools can also delete individual students from the Student Roster.</p>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-2">Full school deletion</h2>
            <p>For full school deletion, contact support; this removes all classes, students, scores, and related records.</p>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-2">Contact</h2>
            <p>Email <a className="text-primary hover:underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> to start a deletion request.</p>
          </div>
        </section>
      </div>
    </main>
  )
}