import Link from 'next/link'
import { ArrowRight, FileText, BarChart3, Database, Users, Shield, Zap, Trophy, MessageCircle, LineChart, Award, CalendarCheck, UserPlus, Fingerprint, IdCard, ClipboardCheck, FileSpreadsheet, Hash, Settings2, BookOpen, PenLine, PlayCircle, ListChecks, BookMarked, Puzzle, Receipt, CreditCard, QrCode, Landmark, TrendingUp, Wallet, MessageSquare, Star, UserCog, Clock, Building2, Calendar, Layers, Headphones, Video, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'CendroClass - School, College & Academy Management',
  description: 'One platform for admissions, attendance, exams, fees, accounts, staff and parents.',
}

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
  const featurePalette = [
    { bg: 'bg-blue-500/10 border-blue-500/20', text: 'text-blue-400' },
    { bg: 'bg-purple-500/10 border-purple-500/20', text: 'text-purple-400' },
    { bg: 'bg-emerald-500/10 border-emerald-500/20', text: 'text-emerald-400' },
    { bg: 'bg-amber-500/10 border-amber-500/20', text: 'text-amber-400' },
    { bg: 'bg-pink-500/10 border-pink-500/20', text: 'text-pink-400' },
    { bg: 'bg-cyan-500/10 border-cyan-500/20', text: 'text-cyan-400' },
    { bg: 'bg-rose-500/10 border-rose-500/20', text: 'text-rose-400' },
    { bg: 'bg-indigo-500/10 border-indigo-500/20', text: 'text-indigo-400' },
  ]

  return (
    <main className="min-h-screen bg-background text-foreground selection:bg-primary/30 overflow-hidden">
      {/* Background gradients */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/30 via-purple-500/15 to-background -z-10" />
      
      {/* Split Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16 lg:pt-32 flex flex-col lg:flex-row items-center gap-12">
        <div className="lg:w-1/2 animate-in fade-in slide-in-from-bottom-8 duration-1000 text-left">
          <div className="inline-flex items-center max-w-full px-3 sm:px-4 py-1.5 mb-6 rounded-full bg-card border border-border text-primary text-sm font-semibold tracking-wide uppercase shadow-sm">
            <span className="flex h-2 w-2 rounded-full bg-primary mr-2 animate-pulse"></span>
            Built by a teacher. For teachers.
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 text-foreground leading-[1.1]">
            Everything Your Institution Needs.<br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">
              In One Place.
            </span>
          </h1>
          <p className="mt-4 text-xl text-muted-foreground mb-10 leading-relaxed max-w-lg">
            Manage admissions, attendance, exams, fees, accounts, staff and parents from one connected platform. Stop juggling registers — start running your institution.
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
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-indigo-500/5 rounded-3xl border border-border/50 shadow-md backdrop-blur-sm transform rotate-6 translate-x-4 translate-y-4 sm:translate-x-8 sm:translate-y-8" />
            {/* Middle Card */}
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-blue-500/5 rounded-3xl border border-border/50 shadow-md backdrop-blur-md transform -rotate-3 -translate-x-2 translate-y-2 sm:-translate-x-4 sm:translate-y-4" />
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
                    <span className="font-bold text-foreground text-sm sm:text-base">Ayesha Khan</span>
                  </div>
                  <span className="font-black text-yellow-600">98.5%</span>
                </div>
                {/* 2nd Place */}
                <div className="flex items-center justify-between bg-zinc-500/10 border border-zinc-500/20 rounded-2xl p-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-zinc-500/20 flex items-center justify-center font-bold text-zinc-400">2</div>
                    <span className="font-bold text-foreground text-sm sm:text-base">Ali Raza</span>
                  </div>
                  <span className="font-black text-zinc-400">95.2%</span>
                </div>
                {/* 3rd Place */}
                <div className="flex items-center justify-between bg-orange-500/10 border border-orange-500/20 rounded-2xl p-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-orange-500/20 flex items-center justify-center font-bold text-orange-500">3</div>
                    <span className="font-bold text-foreground text-sm sm:text-base">Fatima Zahra</span>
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
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-indigo-500/20 blur-[100px] rounded-full -z-10" />
        </div>
      </div>

      {/* Founder story */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 border-t border-border bg-background/50 backdrop-blur-3xl">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6 text-foreground">Why I built this</h2>
          <p className="text-lg text-muted-foreground leading-relaxed mb-8">
            I&apos;m a teacher. I built the tool I wished I&apos;d had. Every evening I watched students wait for their marks, parents wonder how their child was doing, and teachers drown in registers. I started with one thing: a leaderboard so students could see their standing and compete with each other. Then parents asked to follow along — so I made the marks public. Then parents were at work during school hours — so I added WhatsApp. Each feature came from a real moment in a real classroom, not from a spec sheet.
          </p>
          <p className="text-lg text-muted-foreground leading-relaxed mb-10">
            Today it runs admissions, attendance, exams, fees, accounts, staff and parents — but it still starts with that one idea: <span className="text-foreground font-semibold">when students can see their progress, and parents can see it too, everyone does better.</span>
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
            <div className="bg-card border border-border rounded-3xl p-6 border-t-4 border-t-amber-500">
              <Trophy className="w-6 h-6 text-amber-400 mb-3" />
              <h3 className="text-base font-bold mb-2 text-foreground">Students compete</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Live podiums and tiers turn results into motivation, not just marks.</p>
            </div>
            <div className="bg-card border border-border rounded-3xl p-6 border-t-4 border-t-emerald-500">
              <Users className="w-6 h-6 text-emerald-400 mb-3" />
              <h3 className="text-base font-bold mb-2 text-foreground">Parents stay involved</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Marks, attendance and fees reach parents on WhatsApp, even from work.</p>
            </div>
            <div className="bg-card border border-border rounded-3xl p-6 border-t-4 border-t-blue-500">
              <Zap className="w-6 h-6 text-blue-400 mb-3" />
              <h3 className="text-base font-bold mb-2 text-foreground">Teachers save time</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">One Excel upload replaces hours of manual entry and follow-ups.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bento Grid Feature Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 border-t border-border bg-background/50 backdrop-blur-3xl">
        <div className="text-center mb-16 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-150">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 text-foreground">Complete solution for schools, colleges & academies</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">All features designed to streamline operations and connect every stakeholder — from admissions to payroll.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:auto-rows-[280px]">
          {/* Feature 1 - Large spanning 2 columns */}
          <div className="bg-card border border-border rounded-3xl p-8 hover:bg-accent/50 transition-all duration-300 md:col-span-2 relative overflow-hidden group">
            <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-blue-500/10 blur-3xl rounded-full transition-transform group-hover:scale-150 duration-700" />
            <div className="relative z-10">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 border bg-blue-500/10 border-blue-500/20">
                <Zap className="w-7 h-7 text-blue-400" />
              </div>
              <h3 className="text-2xl font-bold mb-3 text-foreground group-hover:text-primary transition-colors">Admissions & Student Records</h3>
              <p className="text-muted-foreground leading-relaxed max-w-md">Enroll students and manage the full roster across classes, sections and sessions.</p>
            </div>
          </div>

          {/* Feature 2 - Standard */}
          <div className="bg-card border border-border rounded-3xl p-8 hover:bg-accent/50 transition-all duration-300 relative overflow-hidden group">
             <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-purple-500/10 blur-3xl rounded-full transition-transform group-hover:scale-150 duration-700" />
             <div className="relative z-10">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 border bg-purple-500/10 border-purple-500/20">
                <Trophy className="w-7 h-7 text-purple-400" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-foreground group-hover:text-primary transition-colors">Exams, Results & Certificates</h3>
              <p className="text-muted-foreground leading-relaxed">Configure grading policies, publish results and slips, generate certificates and live leaderboards.</p>
            </div>
          </div>

          {/* Feature 3 - Standard */}
          <div className="bg-card border border-border rounded-3xl p-8 hover:bg-accent/50 transition-all duration-300 relative overflow-hidden group">
             <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-amber-500/10 blur-3xl rounded-full transition-transform group-hover:scale-150 duration-700" />
             <div className="relative z-10">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 border bg-emerald-500/10 border-emerald-500/20">
                <CalendarCheck className="w-7 h-7 text-emerald-400" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-foreground group-hover:text-primary transition-colors">Attendance & Staff</h3>
              <p className="text-muted-foreground leading-relaxed">Daily attendance (Present / Late / Absent) with QR check-in, staff profiles and role-based access.</p>
            </div>
          </div>

          {/* Feature 4 - Large spanning 2 columns */}
          <div className="bg-card border border-border rounded-3xl p-8 hover:bg-accent/50 transition-all duration-300 md:col-span-2 relative overflow-hidden group flex flex-col justify-end">
            <div className="absolute -left-10 -top-10 w-64 h-64 bg-indigo-500/10 blur-3xl rounded-full transition-transform group-hover:scale-150 duration-700" />
            <div className="relative z-10 flex flex-col items-end text-right">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 border bg-indigo-500/10 border-indigo-500/20 mr-0 ml-auto">
                <Database className="w-7 h-7 text-indigo-400" />
              </div>
              <h3 className="text-2xl font-bold mb-3 text-foreground group-hover:text-primary transition-colors">Fees, Accounts & Payroll</h3>
              <p className="text-muted-foreground leading-relaxed max-w-md">Fee vouchers, RAAST/1BILL collection, accounts statements, profit & loss and payroll in one place.</p>
            </div>
          </div>
        </div>
      </div>
      
      {/* All features */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 border-t border-border bg-background/50 backdrop-blur-3xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 text-foreground">All features</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">Everything you need to run a school, college or academy — in one platform.</p>
        </div>
        <div className="space-y-12">
          {[
            { name: 'Core & students', items: [
              { icon: UserPlus, title: 'Admission Management', desc: 'Enroll students and manage the full roster.' },
              { icon: Fingerprint, title: 'Biometric Attendance', desc: 'Attendance tracking with QR check-in.' },
              { icon: IdCard, title: 'Student Digital ID Cards', desc: 'Generate digital ID cards for students.', soon: true },
              { icon: ClipboardCheck, title: 'Examination Management', desc: 'Tests, marks and grading workflows.' },
              { icon: FileSpreadsheet, title: 'Datasheet & Slips', desc: 'Datasheets and result slips.' },
              { icon: Hash, title: 'Roll No. Slips', desc: 'Roll number slips for exams.' },
              { icon: Settings2, title: 'Custom Grading Policy', desc: 'Configure grading policies.', soon: true },
            ]},
            { name: 'Parent & student engagement', items: [
              { icon: Trophy, title: 'Live Leaderboards', desc: 'Students see their standing and compete.' },
              { icon: Users, title: 'Parents Portal', desc: 'Parents view their child\'s record.' },
              { icon: MessageCircle, title: 'WhatsApp SMS', desc: 'Results and alerts reach parents on WhatsApp.' },
              { icon: Award, title: 'Student Certificates', desc: 'Generate certificates and reports.' },
              { icon: MessageSquare, title: 'Parents Feedback', desc: 'Collect parent feedback.', soon: true },
              { icon: Star, title: 'Ratings & Reviews', desc: 'Ratings and reviews system.', soon: true },
            ]},
            { name: 'Academics', items: [
              { icon: BookOpen, title: 'Homework Management', desc: 'Assign and track homework.' },
              { icon: PenLine, title: 'Assignments Management', desc: 'Manage assignments and submissions.' },
              { icon: ListChecks, title: 'Lesson Plans', desc: 'Plan lessons by subject and class.', soon: true },
              { icon: BookMarked, title: 'Syllabus Management', desc: 'Manage syllabus and chapters.', soon: true },
              { icon: FileText, title: 'Worksheets', desc: 'Worksheets for practice.' },
              { icon: Puzzle, title: 'Practice Materials', desc: 'Practice resources for students.' },
              { icon: PlayCircle, title: 'Guided Video Tutorials', desc: 'Developer-provided help videos.' },
            ]},
            { name: 'Finance', items: [
              { icon: Receipt, title: 'Fee & Vouchers', desc: 'Fee vouchers and collection.' },
              { icon: CreditCard, title: '1BILL Collection', desc: 'Fee collection by consumer number.', soon: true },
              { icon: QrCode, title: '1GO (RAAST QR)', desc: 'Fee collection via QR code.', soon: true },
              { icon: Landmark, title: 'Accounts & Finance', desc: 'Accounts and finance statements.' },
              { icon: TrendingUp, title: 'Profit & Loss', desc: 'Profit and loss statements.', soon: true },
              { icon: Wallet, title: 'Payroll System', desc: 'Staff payroll management.', soon: true },
            ]},
            { name: 'Staff & administration', items: [
              { icon: UserCog, title: 'Staff Management', desc: 'Staff records and profiles.' },
              { icon: Clock, title: 'Staff Attendance', desc: 'Staff time tracking.', soon: true },
              { icon: Shield, title: 'Users & Role Rights', desc: 'Software users and permissions.' },
            ]},
            { name: 'Operations', items: [
              { icon: Building2, title: 'Multi Branch', desc: 'Manage multiple branches.', soon: true },
              { icon: Calendar, title: 'Multi Shift', desc: 'Manage multiple shifts.', soon: true },
              { icon: Layers, title: 'Multi Session', desc: 'Manage multiple sessions.', soon: true },
              { icon: Headphones, title: 'Customer Support', desc: 'Help and assistance.' },
            ]},
          ].map((cat, ci) => (
            <div key={ci}>
              <h3 className="text-xl font-bold mb-4 text-foreground">{cat.name}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {cat.items.map((f, i) => {
                  const palette = featurePalette[(ci * 4 + i) % featurePalette.length];
                  return (
                  <div key={i} className="bg-card border border-border rounded-2xl p-5 hover:bg-accent/50 hover:shadow-lg transition-all duration-300">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 border ${palette.bg}`}>
                      <f.icon className={`w-5 h-5 ${palette.text}`} />
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-base font-bold text-foreground">{f.title}</h4>
                      {f.soon ? <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">Coming soon</span> : null}
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                  </div>
                );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* How it works */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 border-t border-border bg-background/50 backdrop-blur-3xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 text-foreground">How it works</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">Three roles, one connected system.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-card border border-border border-t-4 border-t-blue-500 rounded-3xl p-8">
            <h3 className="text-xl font-bold mb-3 text-blue-400">Admin</h3>
            <p className="text-muted-foreground leading-relaxed">Log in on the web portal and manage the complete branch — admissions, roster, fees, accounts, staff and reports.</p>
          </div>
          <div className="bg-card border border-border border-t-4 border-t-purple-500 rounded-3xl p-8">
            <h3 className="text-xl font-bold mb-3 text-purple-400">Teacher</h3>
            <p className="text-muted-foreground leading-relaxed">Mark attendance, upload homework and assignments, and enter results from one place.</p>
          </div>
          <div className="bg-card border border-border border-t-4 border-t-emerald-500 rounded-3xl p-8">
            <h3 className="text-xl font-bold mb-3 text-emerald-400">Parent</h3>
            <p className="text-muted-foreground leading-relaxed">Log in on the web portal or the app and view only their own child&apos;s record, fees and results.</p>
          </div>
        </div>
      </div>

      {/* Integrations strip */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-border bg-background/50 backdrop-blur-3xl">
        <div className="text-center mb-10">
          <h2 className="text-2xl md:text-3xl font-bold mb-3 text-foreground">Works with the tools you already use</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">Plug into payments, identity and messaging without changing your workflow.</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: CreditCard, title: '1BILL', desc: 'Fee collection by consumer number.', soon: true },
            { icon: QrCode, title: 'RAAST / 1GO', desc: 'Fee collection via QR code.', soon: true },
            { icon: Fingerprint, title: 'QR check-in', desc: 'Attendance via QR + manual.', soon: false },
            { icon: MessageCircle, title: 'WhatsApp', desc: 'Results and alerts to parents.', soon: false },
          ].map((it, i) => (
            <div key={i} className="bg-card border border-border rounded-2xl p-5 text-center">
              <it.icon className="w-7 h-7 mx-auto mb-3 text-primary" />
              <div className="flex items-center justify-center gap-2 mb-1">
                <div className="font-bold text-foreground">{it.title}</div>
                {it.soon ? <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">Soon</span> : null}
              </div>
              <div className="text-xs text-muted-foreground leading-relaxed">{it.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Security & privacy */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-border bg-background/50 backdrop-blur-3xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: Shield, title: 'Role-based access', desc: 'Admin, teacher, staff and parent roles with scoped permissions.' },
            { icon: Lock, title: 'Your data, your control', desc: 'Export or delete your data anytime via our data-deletion process.' },
            { icon: Headphones, title: 'Support included', desc: 'Guided video tutorials and responsive customer support.' },
          ].map((it, i) => (
            <div key={i} className="bg-card border border-border rounded-3xl p-6">
              <it.icon className="w-6 h-6 text-primary mb-3" />
              <h3 className="text-base font-bold mb-2 text-foreground">{it.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{it.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Social proof */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 border-t border-border bg-background/50 backdrop-blur-3xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 text-foreground">Loved by educators</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">Hear from schools and teachers already using the platform.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {[
            { name: 'Aisha Khan', role: 'Principal, City School', quote: 'Admissions, attendance and fees in one place saved us hours every week.' },
            { name: 'Ali Raza', role: 'Math Teacher', quote: 'Uploading marks once and sharing results with parents is effortless now.' },
            { name: 'Fatima Zahra', role: 'Parent', quote: 'I can see my child\'s marks and attendance anytime, even from work.' },
          ].map((t, i) => (
            <div key={i} className="bg-card border border-border rounded-3xl p-6">
              <p className="text-sm text-muted-foreground leading-relaxed mb-4">“{t.quote}”</p>
              <div className="font-bold text-foreground">{t.name}</div>
              <div className="text-xs text-muted-foreground">{t.role}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Pricing */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 border-t border-border bg-background/50 backdrop-blur-3xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 text-foreground">Simple, transparent pricing</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">Start with a 14-day free trial. No credit card required. Upgrade when you&apos;re ready.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {[
            { name: 'Starter', price: '$29', period: '/month', desc: 'For small schools getting started.', features: ['Up to 200 students', 'Admissions & attendance', 'Exams & results', 'Parent portal', 'Email support'], cta: 'Start free trial', highlight: false },
            { name: 'Pro', price: '$79', period: '/month', desc: 'For growing schools and colleges.', features: ['Up to 1,000 students', 'Everything in Starter', 'Fees & accounts', 'WhatsApp & SMS', 'Multi-branch', 'Priority support'], cta: 'Start free trial', highlight: true },
            { name: 'Enterprise', price: 'Custom', period: '', desc: 'For school groups and academies.', features: ['Unlimited students', 'Everything in Pro', 'Payroll & staff', 'Custom integrations', 'Dedicated manager', 'SLA support'], cta: 'Contact sales', highlight: false },
          ].map((p, i) => (
            <div key={i} className={`bg-card border rounded-3xl p-8 flex flex-col ${p.highlight ? 'border-primary shadow-lg shadow-primary/10 scale-105' : 'border-border'}`}>
              <div className="mb-6">
                <h3 className="text-xl font-bold text-foreground mb-2">{p.name}</h3>
                <p className="text-sm text-muted-foreground mb-4">{p.desc}</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-foreground">{p.price}</span>
                  <span className="text-muted-foreground">{p.period}</span>
                </div>
              </div>
              <ul className="space-y-3 mb-8 flex-1">
                {p.features.map((f, j) => (
                  <li key={j} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <span className="text-primary mt-0.5">✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link href={p.cta === 'Contact sales' ? '/contact' : '/contact'}>
                <Button size="lg" className={`w-full h-12 rounded-full font-bold ${p.highlight ? 'bg-primary hover:bg-primary/90 text-primary-foreground' : 'bg-card border border-border text-foreground hover:bg-accent'}`} variant={p.highlight ? 'default' : 'outline'}>
                  {p.cta}
                </Button>
              </Link>
            </div>
          ))}
        </div>
        <p className="text-center text-xs text-muted-foreground mt-8">Prices shown are indicative (dummy) and subject to change.</p>
      </div>

      {/* FAQ */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-24 border-t border-border">
        <h2 className="text-3xl md:text-4xl font-bold mb-10 text-foreground text-center">Frequently asked questions</h2>
        <div className="space-y-3">
          {[
            { q: 'Do I need to install anything?', a: 'No. It runs in the browser on web and mobile, so staff and parents can use it from any device.' },
            { q: 'Can I manage multiple branches and shifts?', a: 'Yes — multi-branch, multi-shift and multi-session are built in, with per-branch data isolation.' },
            { q: 'How do parents get results?', a: 'Parents log in to view their own child\'s record, and results/fee alerts are sent over WhatsApp and SMS.' },
            { q: 'Can I migrate existing data?', a: 'Yes. Import students, marks and fees from Excel/CSV; our support team helps with migration.' },
            { q: 'Is my data safe?', a: 'Role-based access controls who sees what, and you can request data export or deletion at any time.' },
            { q: 'Do you offer support?', a: 'Yes — guided video tutorials plus responsive customer support are included.' },
          ].map((f, i) => (
            <details key={i} className="bg-card border border-border rounded-2xl p-5 group">
              <summary className="font-semibold text-foreground cursor-pointer list-none flex items-center justify-between">
                <span>{f.q}</span>
                <span className="text-muted-foreground group-open:rotate-45 transition-transform">+</span>
              </summary>
              <p className="text-sm text-muted-foreground leading-relaxed mt-3">{f.a}</p>
            </details>
          ))}
        </div>
      </div>

      {/* Demo CTA */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 border-t border-border bg-background/50 backdrop-blur-3xl">
        <div className="bg-card border border-border rounded-3xl p-10 md:p-16 text-center relative overflow-hidden">
          <div className="absolute -top-20 -right-20 w-72 h-72 bg-primary/10 blur-3xl rounded-full" />
          <h2 className="text-3xl md:text-4xl font-bold mb-4 text-foreground relative z-10">See it running for your institution</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto mb-8 relative z-10">Book a free walkthrough — we&apos;ll show you admissions, exams, fees and parent communication end to end.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center relative z-10">
            <Link href="/contact">
              <Button size="lg" className="h-14 px-8 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-full text-lg w-full sm:w-auto shadow-lg hover:shadow-primary/25">
                Request a demo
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
      </div>

      {/* Footer */}
      <footer className="border-t border-border bg-background py-12 text-center relative overflow-hidden">
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/5 blur-[120px] rounded-full pointer-events-none" />
        <p className="text-muted-foreground font-medium relative z-10">© {new Date().getFullYear()} Cendro Class. All rights reserved.</p>
        <div className="mt-3 flex items-center justify-center gap-4 text-xs text-muted-foreground relative z-10">
          <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
          <Link href="/terms" className="hover:text-foreground">Terms</Link>
          <Link href="/data-deletion" className="hover:text-foreground">Data Deletion</Link>
          <Link href="/contact" className="hover:text-foreground">Contact</Link>
        </div>
      </footer>
    </main>
  )
}
