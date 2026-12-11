import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Privacy Policy - CendroClass', description: 'How CendroClass handles school, staff and student data.' }
import { Button } from '@/components/ui/button'
import { Home } from 'lucide-react'

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-background text-foreground p-6 md:p-12">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Privacy Policy</h1>
          <Link href="/">
            <Button variant="outline" size="sm"><Home className="w-4 h-4 mr-2" />Home</Button>
          </Link>
        </div>
        <section className="space-y-3 text-muted-foreground">
          <p>Cendro Class collects school, staff, student, and academic performance data solely to provide result management and leaderboard services.</p>
          <p>Schools are responsible for obtaining consent from parents/guardians before adding student data. Data is stored per tenant and is not shared between schools.</p>
          <p>We do not sell personal data. Data may be processed by infrastructure providers (hosting, database, messaging) under their own privacy terms.</p>
          <p>Parents can request access or deletion of their child&apos;s data by contacting their school, which can submit a deletion request from the dashboard.</p>
          <p>For questions, contact your school administrator.</p>
        </section>
      </div>
    </main>
  )
}
