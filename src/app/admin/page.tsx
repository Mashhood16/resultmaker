import { SchoolManagementView } from './school-management-view'
import { getSchools, getBillingPayments, reviewBillingPaymentAction } from './school-actions'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { LogOut, Home, Building2, CreditCard } from 'lucide-react'
import { signOut } from '@/auth'
import Link from 'next/link'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export default async function AdminDashboard() {
  const session = await auth()
  if (!session?.user || session.user.role !== 'admin') {
    redirect('/login')
  }

  const [schools, payments] = await Promise.all([
    getSchools(),
    getBillingPayments(),
  ])

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-black text-white p-4 md:p-8">
      <header className="flex flex-col md:flex-row justify-between items-center mb-8 max-w-5xl mx-auto gap-4">
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400">
          Admin Dashboard
        </h1>
        <div className="flex gap-4">
          <Link href="/">
            <Button variant="outline" className="border-zinc-800 bg-zinc-900 text-white hover:bg-zinc-800">
              <Home className="w-4 h-4 mr-2" />
              Home
            </Button>
          </Link>
          <form action={async () => {
            'use server'
            await signOut()
          }}>
            <Button variant="outline" type="submit" className="border-zinc-800 bg-zinc-900 text-white hover:bg-zinc-800">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </form>
        </div>
      </header>
      
      <main className="flex justify-center flex-col items-center max-w-5xl mx-auto">
        <Tabs defaultValue="schools" className="w-full flex-col">
          <TabsList className="flex w-full justify-start overflow-x-auto bg-zinc-900/50 border-b border-zinc-800 rounded-none p-0 mb-8 h-14 items-end">
            <TabsTrigger value="schools" className="rounded-none border-b-2 border-transparent data-active:border-indigo-500 data-active:!bg-transparent data-active:!text-indigo-400 hover:text-zinc-200 transition-all font-semibold h-12 px-6 flex items-center justify-center text-sm bg-transparent shadow-none">
              <Building2 className="w-4 h-4 mr-2" />
              Manage Schools
            </TabsTrigger>
            <TabsTrigger value="payments" className="rounded-none border-b-2 border-transparent data-active:border-emerald-500 data-active:!bg-transparent data-active:!text-emerald-400 hover:text-zinc-200 transition-all font-semibold h-12 px-6 flex items-center justify-center text-sm bg-transparent shadow-none">
              <CreditCard className="w-4 h-4 mr-2" />
              PKR Payments ({payments.filter(p => p.status === 'PENDING').length} pending)
            </TabsTrigger>
          </TabsList>

          <TabsContent value="schools" className="mt-0 focus-visible:ring-0 w-full flex justify-center">
            <div className="w-full max-w-4xl">
              <SchoolManagementView initialSchools={schools} />
            </div>
          </TabsContent>

          <TabsContent value="payments" className="mt-0 focus-visible:ring-0 w-full flex justify-center">
            <div className="w-full max-w-4xl bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden">
              {payments.length === 0 ? (
                <div className="p-10 text-center text-zinc-400 text-sm">
                  No subscription payments submitted yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-800 text-xs uppercase text-zinc-400 bg-zinc-950/60">
                        <th className="py-3 px-4">School</th>
                        <th className="py-3 px-4">Plan & Amount</th>
                        <th className="py-3 px-4">Method & Ref</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                      {payments.map((p) => (
                        <tr key={p.id}>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-white">{p.school.name}</div>
                            <div className="text-xs text-zinc-400">@{p.school.username}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="uppercase font-medium text-indigo-300">{p.planTier}</div>
                            <div className="text-xs text-zinc-400">PKR {p.amountPkr.toLocaleString()}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="uppercase text-zinc-200">{p.method}</div>
                            <div className="text-xs font-mono text-zinc-400">{p.reference || '—'}</div>
                            {p.proofNote && <div className="text-xs text-zinc-500">{p.proofNote}</div>}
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
                                  <Button type="submit" size="sm" variant="outline" className="border-zinc-700 text-zinc-300 hover:bg-zinc-800 h-8">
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
