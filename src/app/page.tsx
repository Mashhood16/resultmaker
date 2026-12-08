import Link from 'next/link'
import { ArrowRight, Trophy, Zap, CalendarCheck, Database, Award } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function LandingPage() {
  const session = await auth()

  if (session?.user) {
    if (session.user.role === 'admin') {
      redirect('/admin')
    } else {
      redirect('/dashboard')
    }
  }

  return (
    <main className="min-h-screen bg-white text-foreground">
      {/* Hero */}
      <section className="border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div>
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary mb-6">
                <span className="w-2 h-2 rounded-full bg-primary" />
                School result management, simplified
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground leading-[1.05] mb-6">
                Results, rankings, and parent updates
                <span className="block text-primary mt-2">in one place.</span>
              </h1>
              <p className="text-lg text-muted-foreground leading-relaxed max-w-xl mb-8">
                CendroClass helps schools manage scores, attendance, and public leaderboards without spreadsheets.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link href="/dashboard">
                  <Button size="lg" className="h-12 px-7 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl w-full sm:w-auto">
                    Go to Dashboard
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </Link>
                <Link href="/login">
                  <Button size="lg" variant="outline" className="h-12 px-7 bg-white border-border text-foreground hover:bg-secondary rounded-xl w-full sm:w-auto">
                    Sign In
                  </Button>
                </Link>
              </div>
            </div>

            {/* Product preview */}
            <div className="relative">
              <div className="bg-white border border-border rounded-2xl shadow-sm p-6 sm:p-8">
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-border">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Live Rankings</p>
                    <p className="text-xl font-bold text-foreground">Grade 10 — Midterms</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Trophy className="w-5 h-5 text-primary" />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-sm font-bold">1</span>
                      <span className="font-semibold text-foreground">Sarah Jenkins</span>
                    </div>
                    <span className="font-bold text-amber-700">98.5%</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/50 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-white border border-border text-foreground flex items-center justify-center text-sm font-bold">2</span>
                      <span className="font-semibold text-foreground">Michael Chen</span>
                    </div>
                    <span className="font-bold text-foreground">95.2%</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-orange-200 bg-orange-50 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center text-sm font-bold">3</span>
                      <span className="font-semibold text-foreground">Emma Wilson</span>
                    </div>
                    <span className="font-bold text-orange-700">92.8%</span>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-border">
                  <div className="w-full py-3 bg-primary text-primary-foreground rounded-xl flex items-center justify-center gap-2 font-semibold text-sm">
                    <Award className="w-4 h-4" />
                    Generate Certificate
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-secondary/40 border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-semibold text-primary mb-3">What you can do</p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground mb-4">
              Everything a school needs to run results.
            </h2>
            <p className="text-muted-foreground text-lg">
              From score entry to public leaderboards and parent alerts — built for real school workflows.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-border rounded-2xl p-6 sm:p-8">
              <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center mb-5">
                <Zap className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">Manual Grading & Feedback</h3>
              <p className="text-muted-foreground leading-relaxed">
                Grade tests, assign marks per question, and send personalized feedback to parents via WhatsApp.
              </p>
            </div>

            <div className="bg-white border border-border rounded-2xl p-6 sm:p-8">
              <div className="w-12 h-12 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center mb-5">
                <Trophy className="w-6 h-6 text-violet-600" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">Interactive Podiums</h3>
              <p className="text-muted-foreground leading-relaxed">
                Live, dynamic leaderboards to celebrate student success for every class and subject.
              </p>
            </div>

            <div className="bg-white border border-border rounded-2xl p-6 sm:p-8">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mb-5">
                <CalendarCheck className="w-6 h-6 text-emerald-600" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">Daily Attendance & Alerts</h3>
              <p className="text-muted-foreground leading-relaxed">
                Mark each student Present, Late, or Absent with one tap, and queue WhatsApp alerts for absent students.
              </p>
            </div>

            <div className="bg-white border border-border rounded-2xl p-6 sm:p-8">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mb-5">
                <Database className="w-6 h-6 text-indigo-600" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">Offline Roster Sync</h3>
              <p className="text-muted-foreground leading-relaxed">
                Upload Excel (.xlsx) or CSV files to instantly update leaderboards with offline exam marks.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} CendroClass. All rights reserved.</p>
          <div className="flex items-center gap-5 text-sm text-muted-foreground">
            <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">Terms</Link>
            <Link href="/data-deletion" className="hover:text-foreground transition-colors">Data Deletion</Link>
          </div>
        </div>
      </footer>
    </main>
  )
}
