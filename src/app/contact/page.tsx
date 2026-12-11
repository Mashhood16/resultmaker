'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const name = String(data.get('name') || '')
    const email = String(data.get('email') || '')
    const school = String(data.get('school') || '')
    const message = String(data.get('message') || '')
    const subject = encodeURIComponent(`Demo request: ${school || 'School'}`)
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\nSchool: ${school}\n\n${message}`
    )
    window.location.href = `mailto:hello@example.com?subject=${subject}&body=${body}`
    setSubmitted(true)
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <Link href="/" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-8">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to home
        </Link>
        <h1 className="text-4xl font-extrabold tracking-tight mb-4">Request a demo</h1>
        <p className="text-muted-foreground mb-10 leading-relaxed">
          Tell us about your institution and we&apos;ll set up a walkthrough. Prefer email? Write to{' '}
          <a className="text-primary hover:underline" href="mailto:hello@example.com">hello@example.com</a>.
        </p>

        {submitted ? (
          <div className="bg-card border border-border rounded-3xl p-8 text-center">
            <h2 className="text-xl font-bold mb-2">Thanks — your email client should open now.</h2>
            <p className="text-muted-foreground">If it didn&apos;t, email us directly at hello@example.com.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="name" className="block text-sm font-medium mb-2">Your name</label>
              <input id="name" name="name" required className="w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-2">Email</label>
              <input id="email" name="email" type="email" required className="w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
            <div>
              <label htmlFor="school" className="block text-sm font-medium mb-2">School / college / academy</label>
              <input id="school" name="school" className="w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
            <div>
              <label htmlFor="message" className="block text-sm font-medium mb-2">What do you need?</label>
              <textarea id="message" name="message" rows={4} className="w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
            <Button type="submit" size="lg" className="h-12 px-8 rounded-full font-bold">
              Send request <Send className="ml-2 w-4 h-4" />
            </Button>
          </form>
        )}
      </div>
    </main>
  )
}