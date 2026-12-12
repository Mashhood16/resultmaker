import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Terms of Service - CendroClass', description: 'Terms of service for CendroClass.' }
import { Button } from '@/components/ui/button'
import { Home, FileText } from 'lucide-react'

const CONTACT_EMAIL = 'hello@example.com'

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-background text-foreground p-6 md:p-12">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <FileText className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Terms of Service</h1>
              <p className="text-xs text-muted-foreground">Last updated: December 2026</p>
            </div>
          </div>
          <Link href="/">
            <Button variant="outline" size="sm"><Home className="w-4 h-4 mr-2" />Home</Button>
          </Link>
        </div>

        <section className="space-y-6 text-muted-foreground leading-relaxed">
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-2">Pilot basis</h2>
            <p>Cendro Class is provided on a pilot basis for schools. Schools are responsible for the accuracy of uploaded data and for lawful use of the service.</p>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-2">Service availability</h2>
            <p>The service is provided &quot;as is&quot; during the pilot. We may update features or discontinue the pilot with reasonable notice.</p>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-2">Your data</h2>
            <p>Schools retain ownership of their data and may export it at any time from the Data Export page.</p>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-2">Agreement</h2>
            <p>By using the service, you agree to these terms.</p>
            <p className="text-sm">Questions? Email <a className="text-primary hover:underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
          </div>
        </section>
      </div>
    </main>
  )
}