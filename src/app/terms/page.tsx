import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Terms of Service - CendroClass', description: 'Terms of service for CendroClass.' }
import { Button } from '@/components/ui/button'
import { Home } from 'lucide-react'

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-background text-foreground p-6 md:p-12">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Terms of Service</h1>
          <Link href="/">
            <Button variant="outline" size="sm"><Home className="w-4 h-4 mr-2" />Home</Button>
          </Link>
        </div>
        <section className="space-y-3 text-muted-foreground">
          <p>Cendro Class is provided on a pilot basis for schools. Schools are responsible for the accuracy of uploaded data and for lawful use of the service.</p>
          <p>The service is provided &quot;as is&quot; during the pilot. We may update features or discontinue the pilot with reasonable notice.</p>
          <p>Schools retain ownership of their data and may export it at any time from the Data Export page.</p>
          <p>By using the service, you agree to these terms.</p>
        </section>
      </div>
    </main>
  )
}
