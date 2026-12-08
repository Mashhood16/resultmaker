import { SchoolManagementView } from './school-management-view'
import {
  getSchools,
  getBillingPayments,
  getAdminPlatformStats,
  reviewBillingPaymentAction,
} from './school-actions'
import { rawAuth, signOut } from '@/auth'
import { redirect } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { LogOut, Home, Building2, CreditCard, Users, GraduationCap, MessageSquare, Activity } from 'lucide-react'
import Link from 'next/link'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export const dynamic = 'force-dynamic'

export default async function AdminDashboard() {
  const session = await rawAuth()
  if (!session?.user || session.user.role !== 'admin') {
    redirect('/login')
  }

  const [schools, payments, stats] = await Promise.all([
    getSchools(),
    getBillingPayments(),
    getAdminPlatformStats(),
  ])

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-background text-foreground p-4 md:p-8">
      <header className="flex flex-col md:flex-row justify-between items-center mb-8 max-w-6xl mx-auto gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400">
            Super Admin Control Center
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Manage all school tenants, subscriptions, passwords, and impersonate any school dashboard.
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/">
            <Button variant="outline" className="border-border bg-card text-foreground hover:bg-accent">
              <Home className="w-4 h-4 mr-2" />
              Home
            </Button>
          </Link>
          <form action={async () => {
            'use server'
            await signOut()
          }}>
            <Button variant="outline" type="submit" className="border-border bg-card text-foreground hover:bg-accent">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </form>
        </div>
      </header>

      {/* Platform KPI Strip */}
      <section className="max-w-6xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="p-4 rounded-2xl bg-card/60 border border-border">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-indigo-400" />
            Schools
          </div>
          <div className="text-2xl font-bold mt-1">{stats.totalSchools}</div>
          <div className="text-[11px] text-emerald-400">{stats.activeSchools} active</div>
        </div>

        <div className="p-4 rounded-2xl bg-card/60 border border-border">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-sky-400" />
            Students & Teachers
          </div>
          <div className="text-2xl font-bold mt-1">{stats.totalStudents}</div>
          <div className="text-[11px] text-muted-foreground">{stats.totalTeachers} teachers</div>
        </div>

        <div className="p-4 rounded-2xl bg-card/60 border border-border">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            Total Scores Recorded
          </div>
          <div className="text-2xl font-bold mt-1">{stats.totalScores.toLocaleString()}</div>
          <div className="text-[11px] text-muted-foreground">Across all schools</div>
        </div>

        <div className="p-4 rounded-2xl bg-card/60 border border-border">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
            WhatsApp & Payments
          </div>
          <div className="text-2xl font-bold mt-1">{stats.pendingWhatsapp} queued</div>
          <div className="text-[11px] text-amber-400">
            {stats.failedWhatsapp} failed • {stats.pendingPayments} PKR pending
          </div>
        </div>
      </section>

      <main className="flex justify-center flex-col items-center max-w-6xl mx-auto">
        <Tabs defaultValue="schools" className="w-full flex-col">
          <TabsList className="flex w-full justify-start overflow-x-auto bg-card/50 border-b border-border rounded-none p-0 mb-8 h-14 items-end">
            <TabsTrigger value="schools" className="rounded-none border-b-2 border-transparent data-active:border-indigo-500 data-active:!bg-transparent data-active:!text-indigo-400 hover:text-foreground transition-all font-semibold h-12 px-6 flex items-center justify-center text-sm bg-transparent shadow-none">
              <Building2 className="w-4 h-4 mr-2" />
              Manage Schools ({schools.length})
            </TabsTrigger>
            <TabsTrigger value="payments" className="rounded-none border-b-2 border-transparent data-active:border-emerald-500 data-active:!bg-transparent data-active:!text-emerald-400 hover:text-foreground transition-all font-semibold h-12 px-6 flex items-center justify-center text-sm bg-transparent shadow-none">
              <CreditCard className="w-4 h-4 mr-2" />
              PKR Payments ({payments.filter(p => p.status === 'PENDING').length} pending)
            </TabsTrigger>
          </TabsList>

          <TabsContent value="schools" className="mt-0 focus-visible:ring-0 w-full">
            <SchoolManagementView initialSchools={schools} />
          </TabsContent>

          <TabsContent value="payments" className="mt-0 focus-visible:ring-0 w-full">
            <div className="w-full bg-card/60 border border-border rounded-2xl overflow-hidden">
              {payments.length === 0 ? (
                <div className="p-10 text-center text-muted-foreground text-sm">
                  No subscription payments submitted yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-border text-xs uppercase text-muted-foreground bg-background/60">
                        <th className="py-3 px-4">School</th>
                        <th className="py-3 px-4">Plan & Amount</th>
                        <th className="py-3 px-4">Method & Ref</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {payments.map((p) => (
                        <tr key={p.id}>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-foreground">{p.school.name}</div>
                            <div className="text-xs text-muted-foreground">@{p.school.username}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="uppercase font-medium text-indigo-300">{p.planTier}</div>
                            <div className="text-xs text-muted-foreground">PKR {p.amountPkr.toLocaleString()}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="uppercase text-foreground">{p.method}</div>
                            <div className="text-xs font-mono text-muted-foreground">{p.reference || '—'}</div>
                            {p.proofNote && <div className="text-xs text-muted-foreground">{p.proofNote}</div>}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              p.status === 'APPROVED' || p.status === 'PAID'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : p.status === 'REJECTED'
                                ? 'bg-red-500/15 text-red-300'
                                : 'bg-amber-500/15 text-amber-300'
                            }`}>
                              {p.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {p.status === 'PENDING' && (
                              <div className="flex justify-end gap-2">
                                <form action={async (fd: FormData) => { 'use server'; await reviewBillingPaymentAction(fd); }}>
                                  <input type="hidden" name="paymentId" value={p.id} />
                                  <input type="hidden" name="decision" value="APPROVED" />
                                  <Button type="submit" size="sm" className="bg-emerald-600 hover:bg-emerald-500 text-white h-8">
                                    Approve
                                  </Button>
                                </form>
                                <form action={async (fd: FormData) => { 'use server'; await reviewBillingPaymentAction(fd); }}>
                                  <input type="hidden" name="paymentId" value={p.id} />
                                  <input type="hidden" name="decision" value="REJECTED" />
                                  <Button type="submit" size="sm" variant="outline" className="border-border text-muted-foreground hover:bg-accent h-8">
                                    Reject
                                  </Button>
                                </form>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
