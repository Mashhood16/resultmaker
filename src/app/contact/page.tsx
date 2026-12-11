'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Send, Mail, Phone, MessageCircle, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

// TODO: replace with real contact details when provided by the owner.
const CONTACT_EMAIL = 'hello@example.com'
const CONTACT_PHONE = '+92 300 0000000'

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = e.currentTarget
    const data = new FormData(form)
    const name = String(data.get('name') || '')
    const email = String(data.get('email') || '')
    const phone = String(data.get('phone') || '')
    const school = String(data.get('school') || '')
    const preferred = String(data.get('preferred') || 'Email')
    const message = String(data.get('message') || '')
    const subject = encodeURIComponent(`Demo request: ${school || 'School'}`)
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\nPhone: ${phone}\nSchool: ${school}\nPreferred contact: ${preferred}\n\n${message}`
    )
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`
    setTimeout(() => {
      setLoading(false)
      setSubmitted(true)
    }, 400)
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <Link href="/" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-8">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to home
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Info column */}
          <aside className="lg:col-span-2 space-y-4">
            <h1 className="text-4xl font-extrabold tracking-tight">Request a demo</h1>
            <p className="text-muted-foreground leading-relaxed">
              Tell us about your institution and we&apos;ll set up a personalized walkthrough. No credit card required.
            </p>

            <div className="bg-card border border-border rounded-3xl p-6 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-foreground">Email</div>
                  <a className="text-sm text-primary hover:underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-foreground">Phone / WhatsApp</div>
                  <a className="text-sm text-muted-foreground hover:text-foreground" href={`tel:${CONTACT_PHONE.replace(/\s/g, '')}`}>{CONTACT_PHONE}</a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-foreground">Response time</div>
                  <div className="text-sm text-muted-foreground">Within 1 business day</div>
                </div>
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              Prefer email? Write directly to{' '}
              <a className="text-primary hover:underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
            </p>
          </aside>

          {/* Form column */}
          <section className="lg:col-span-3">
            {submitted ? (
              <div className="bg-card border border-border rounded-3xl p-10 text-center">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
                <h2 className="text-2xl font-bold mb-2">Thanks — your email client should open now.</h2>
                <p className="text-muted-foreground mb-6">
                  If it didn&apos;t, email us directly at{' '}
                  <a className="text-primary hover:underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Link href="/" className="inline-flex items-center justify-center h-9 px-2.5 rounded-full border border-border bg-background hover:bg-muted text-sm font-medium">
                    Back to home
                  </Link>
                  <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex items-center justify-center h-9 px-2.5 rounded-full bg-primary text-primary-foreground hover:brightness-110 text-sm font-medium">
                    Email us again
                  </a>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="bg-card border border-border rounded-3xl p-6 sm:p-8 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium mb-2">Your name *</label>
                    <input id="name" name="name" required aria-required="true" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium mb-2">Email *</label>
                    <input id="email" name="email" type="email" required aria-required="true" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium mb-2">Phone (optional)</label>
                    <input id="phone" name="phone" type="tel" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
                  </div>
                  <div>
                    <label htmlFor="school" className="block text-sm font-medium mb-2">School / college / academy</label>
                    <input id="school" name="school" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
                  </div>
                </div>
                <div>
                  <label htmlFor="preferred" className="block text-sm font-medium mb-2">Preferred contact method</label>
                  <select id="preferred" name="preferred" defaultValue="Email" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50">
                    <option>Email</option>
                    <option>WhatsApp</option>
                    <option>Phone call</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="message" className="block text-sm font-medium mb-2">What do you need?</label>
                  <textarea id="message" name="message" rows={5} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
                </div>
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <p className="text-xs text-muted-foreground">* Required fields</p>
                  <Button type="submit" size="lg" disabled={loading} className="h-12 px-8 rounded-full font-bold">
                    {loading ? 'Opening…' : 'Send request'} <Send className="ml-2 w-4 h-4" />
                  </Button>
                </div>
              </form>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}