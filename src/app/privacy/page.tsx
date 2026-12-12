import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Privacy Policy - CendroClass', description: 'How CendroClass handles school, staff and student data.' }
import { Button } from '@/components/ui/button'
import { Home, Shield } from 'lucide-react'

const CONTACT_EMAIL = 'hello@example.com'

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-background text-foreground p-6 md:p-12">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Privacy Policy</h1>
              <p className="text-xs text-muted-foreground">Last updated: December 2026</p>
            </div>
          </div>
          <Link href="/">
            <Button variant="outline" size="sm"><Home className="w-4 h-4 mr-2" />Home</Button>
          </Link>
        </div>

        <section className="space-y-6 text-muted-foreground leading-relaxed">
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-2">What we collect</h2>
            <p>Cendro Class collects school, staff, student, and academic performance data solely to provide result management, attendance, fees and leaderboard services.</p>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-2">How it is used</h2>
            <p>Schools are responsible for obtaining consent from parents/guardians before adding student data. Data is stored per tenant and is not shared between schools.</p>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-2">Sharing</h2>
            <p>We do not sell personal data. Data may be processed by infrastructure providers (hosting, database, messaging) under their own privacy terms.</p>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-2">Your rights</h2>
            <p>Parents can request access or deletion of their child&apos;s data by contacting their school, which can submit a deletion request from the dashboard.</p>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-2">Contact</h2>
            <p>For questions, contact your school administrator or email <a className="text-primary hover:underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
          </div>
        </section>
      </div>
    </main>
  )
}