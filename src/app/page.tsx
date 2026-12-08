import Link from 'next/link'
import { ArrowRight, FileText, BarChart3, Database, Users, Shield, Zap, Trophy, MessageCircle, LineChart, Award, CalendarCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const dynamic = 'force-dynamic'

import { auth } from '@/auth'
import { redirect } from 'next/navigation'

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
    <main className="min-h-screen bg-background text-foreground selection:bg-primary/30 overflow-hidden">
      {/* Light mode: bold top color block that fades into the page */}
      <div className="absolute top-0 left-0 right-0 h-[520px] bg-gradient-to-b from-primary/[0.07] via-primary/[0.03] to-transparent -z-10 dark:from-primary/20 dark:via-primary/5 dark:to-transparent" />
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-400/15 via-transparent to-transparent -z-10 dark:from-indigo-500/20" />
      {/* Accent line */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-indigo-500 to-violet-500" />
      
      {/* Split Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16 lg:pt-32 flex flex-col lg:flex-row items-center gap-12">
        <div className="lg:w-1/2 animate-in fade-in slide-in-from-bottom-8 duration-1000 text-left">
          <div className="inline-flex items-center max-w-full px-3 sm:px-4 py-1.5 mb-6 rounded-full bg-card border border-border text-primary text-sm font-semibold tracking-wide uppercase shadow-sm">
            <span className="flex h-2 w-2 rounded-full bg-primary mr-2 animate-pulse"></span>
            The Future of School Administration
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 text-foreground leading-[1.1]">
            Result Management & <br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">
              Live Leaderboards.
            </span>
          </h1>
          <p className="mt-4 text-xl text-muted-foreground mb-10 leading-relaxed max-w-lg">
            Cendro Class revolutionizes school administration. Manage scores, track student performance, and share results on beautiful real-time podiums.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Link href="/dashboard">
              <Button size="lg" className="h-14 px-8 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-full text-lg w-full sm:w-auto transition-all shadow-lg hover:shadow-primary/25">
                Go to Dashboard
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="h-14 px-8 bg-card border-border text-foreground hover:bg-accent rounded-full text-lg w-full sm:w-auto shadow-sm">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
        
        {/* Abstract Visual Right Side */}
        <div className="lg:w-1/2 relative w-full h-[400px] lg:h-[600px] animate-in fade-in slide-in-from-right-8 duration-1000 delay-300">
          {/* Abstract overlapping cards representing UI */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[85%] max-w-sm sm:max-w-md h-[300px] sm:h-[400px] perspective-1000">
            {/* Back Card */}
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/15 to-indigo-500/8 rounded-3xl border border-border/50 shadow-md backdrop-blur-sm transform rotate-6 translate-x-4 translate-y-4 sm:translate-x-8 sm:translate-y-8" />
            {/* Middle Card */}
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/15 to-blue-500/8 rounded-3xl border border-border/50 shadow-md backdrop-blur-md transform -rotate-3 -translate-x-2 translate-y-2 sm:-translate-x-4 sm:translate-y-4" />
            {/* Front Card */}
            <div className="absolute inset-0 bg-card rounded-3xl border border-border shadow-2xl backdrop-blur-xl p-5 sm:p-6 flex flex-col overflow-hidden">
              {/* Mock App Header */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <div className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-1">Live Rankings</div>
                  <div className="text-lg sm:text-xl font-black text-foreground">Grade 10 - Midterms</div>
                </div>
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
                  <Trophy className="w-4 h-4 text-primary" />
                </div>
              </div>

              {/* Mock Leaderboard Items */}
              <div className="space-y-3">
                {/* 1st Place */}
                <div className="flex items-center justify-between bg-yellow-500/10 border border-yellow-500/20 rounded-2xl p-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-yellow-500/20 flex items-center justify-center font-bold text-yellow-600">1</div>
                    <span className="font-bold text-foreground text-sm sm:text-base">Sarah Jenkins</span>
                  </div>
                  <span className="font-black text-yellow-600">98.5%</span>
                </div>
                {/* 2nd Place */}
                <div className="flex items-center justify-between bg-zinc-500/10 border border-zinc-500/20 rounded-2xl p-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-zinc-500/20 flex items-center justify-center font-bold text-zinc-400">2</div>
                    <span className="font-bold text-foreground text-sm sm:text-base">Michael Chen</span>
                  </div>
                  <span className="font-black text-zinc-400">95.2%</span>
                </div>
                {/* 3rd Place */}
                <div className="flex items-center justify-between bg-orange-500/10 border border-orange-500/20 rounded-2xl p-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-orange-500/20 flex items-center justify-center font-bold text-orange-500">3</div>
                    <span className="font-bold text-foreground text-sm sm:text-base">Emma Wilson</span>
                  </div>
                  <span className="font-black text-orange-500">92.8%</span>
                </div>
              </div>

              {/* Mock Action Button */}
              <div className="mt-auto pt-4">
                <div className="w-full py-3 bg-primary text-primary-foreground rounded-xl flex items-center justify-center gap-2 font-bold text-sm shadow-lg shadow-primary/25">
                  <Award className="w-4 h-4" />
                  Generate Certificate
                </div>
              </div>
            </div>
          </div>
          {/* Glowing orb */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-indigo-500/25 blur-[100px] rounded-full -z-10" />
        </div>
      </div>

      {/* Bento Grid Feature Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 border-t border-border bg-gradient-to-b from-background/50 to-primary/5 backdrop-blur-3xl">
        <div className="text-center mb-16 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-150">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 text-foreground">Everything a school needs</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">Stop wrestling with spreadsheets. Cendro Class streamlines the entire assessment pipeline from score entry to live 3D leaderboards.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:auto-rows-[280px]">
          {/* Feature 1 - Large spanning 2 columns */}
          <div className="bg-card border border-border rounded-3xl p-8 hover:bg-accent/50 transition-all duration-300 md:col-span-2 relative overflow-hidden group">
            <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-blue-500/10 blur-3xl rounded-full transition-transform group-hover:scale-150 duration-700" />
            <div className="relative z-10">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 border bg-blue-500/10 border-blue-500/20">
                <Zap className="w-7 h-7 text-blue-400" />
              </div>
              <h3 className="text-2xl font-bold mb-3 text-foreground group-hover:text-primary transition-colors">Manual Grading & Feedback</h3>
              <p className="text-muted-foreground leading-relaxed max-w-md">Grade tests, assign marks per question, and send personalized feedback to parents via WhatsApp.</p>
            </div>
          </div>

          {/* Feature 2 - Standard */}
          <div className="bg-card border border-border rounded-3xl p-8 hover:bg-accent/50 transition-all duration-300 relative overflow-hidden group">
             <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-purple-500/10 blur-3xl rounded-full transition-transform group-hover:scale-150 duration-700" />
             <div className="relative z-10">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 border bg-purple-500/10 border-purple-500/20">
                <Trophy className="w-7 h-7 text-purple-400" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-foreground group-hover:text-primary transition-colors">Interactive Podiums</h3>
              <p className="text-muted-foreground leading-relaxed">Live, dynamic 3D-style podium leaderboards to celebrate student success for every class and subject.</p>
            </div>
          </div>

          {/* Feature 3 - Standard */}
          <div className="bg-card border border-border rounded-3xl p-8 hover:bg-accent/50 transition-all duration-300 relative overflow-hidden group">
             <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-amber-500/10 blur-3xl rounded-full transition-transform group-hover:scale-150 duration-700" />
             <div className="relative z-10">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 border bg-emerald-500/10 border-emerald-500/20">
                <CalendarCheck className="w-7 h-7 text-emerald-400" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-foreground group-hover:text-primary transition-colors">Daily Attendance & Alerts</h3>
              <p className="text-muted-foreground leading-relaxed">Mark each student Present, Late, or Absent with one tap, and queue WhatsApp alerts for absent students.</p>
            </div>
          </div>

          {/* Feature 4 - Large spanning 2 columns */}
          <div className="bg-card border border-border rounded-3xl p-8 hover:bg-accent/50 transition-all duration-300 md:col-span-2 relative overflow-hidden group flex flex-col justify-end">
            <div className="absolute -left-10 -top-10 w-64 h-64 bg-indigo-500/10 blur-3xl rounded-full transition-transform group-hover:scale-150 duration-700" />
            <div className="relative z-10 flex flex-col items-end text-right">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 border bg-indigo-500/10 border-indigo-500/20 mr-0 ml-auto">
                <Database className="w-7 h-7 text-indigo-400" />
              </div>
              <h3 className="text-2xl font-bold mb-3 text-foreground group-hover:text-primary transition-colors">Offline Roster Sync</h3>
              <p className="text-muted-foreground leading-relaxed max-w-md">Seamlessly upload Excel (.xlsx) or CSV files to instantly update real-time leaderboards with offline exam marks.</p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Footer */}
      <footer className="border-t border-border bg-background py-12 text-center relative overflow-hidden">
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/5 blur-[120px] rounded-full pointer-events-none" />
        <p className="text-muted-foreground font-medium relative z-10">© {new Date().getFullYear()} Cendro Class. All rights reserved.</p>
        <div className="mt-3 flex items-center justify-center gap-4 text-xs text-muted-foreground relative z-10">
          <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
          <Link href="/terms" className="hover:text-foreground">Terms</Link>
          <Link href="/data-deletion" className="hover:text-foreground">Data Deletion</Link>
        </div>
      </footer>
    </main>
  )
}
