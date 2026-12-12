import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { FinanceExportButton } from "./export-button";
import { EmptyState } from "@/components/empty-state";
import { BarChart3 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function FinancePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "school" && session.user.role !== "admin") redirect("/dashboard");
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) redirect("/dashboard");

  const [invoices, payroll] = await Promise.all([
    prisma.feeInvoice.findMany({ where: { schoolId } }),
    prisma.payrollRecord.findMany({ where: { schoolId } }),
  ]);

  // Aggregate by month
  const months = new Set<string>();
  invoices.forEach((i) => i.month && months.add(i.month));
  payroll.forEach((p) => months.add(p.month));

  const rows = Array.from(months).sort().reverse().map((m) => {
    const rev = invoices.filter((i) => i.month === m && i.status === "PAID").reduce((a, i) => a + i.amount, 0);
    const exp = payroll.filter((p) => p.month === m).reduce((a, p) => a + p.netAmount, 0);
    return { month: m, revenue: rev, expenses: exp, profit: rev - exp };
  });

  const totalRev = invoices.filter((i) => i.status === "PAID").reduce((a, i) => a + i.amount, 0);
  const totalExp = payroll.reduce((a, p) => a + p.netAmount, 0);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Accounts & Finance (Profit & Loss)</h1>
          <p className="text-muted-foreground text-sm mt-1">Monthly revenue, expenses, and profit.</p>
        </div>
        <FinanceExportButton rows={rows} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card/70 border border-border rounded-2xl p-5">
          <div className="text-xs text-muted-foreground uppercase">Total Revenue</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">{totalRev.toLocaleString()}</div>
        </div>
        <div className="bg-card/70 border border-border rounded-2xl p-5">
          <div className="text-xs text-muted-foreground uppercase">Total Expenses</div>
          <div className="text-2xl font-bold text-rose-400 mt-1">{totalExp.toLocaleString()}</div>
        </div>
        <div className="bg-card/70 border border-border rounded-2xl p-5">
          <div className="text-xs text-muted-foreground uppercase">Net Profit</div>
          <div className={`text-2xl font-bold mt-1 ${(totalRev - totalExp) >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{(totalRev - totalExp).toLocaleString()}</div>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={BarChart3} title="No financial data yet" description="Generate fees and payroll first." />
      ) : (
        <div className="bg-card/70 border border-border rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase text-muted-foreground bg-background/60">
                <th className="py-3 px-4">Month</th>
                <th className="py-3 px-4">Revenue</th>
                <th className="py-3 px-4">Expenses</th>
                <th className="py-3 px-4">Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.month}>
                  <td className="py-3 px-4 font-medium text-foreground">{r.month}</td>
                  <td className="py-3 px-4 text-emerald-400">{r.revenue.toLocaleString()}</td>
                  <td className="py-3 px-4 text-rose-400">{r.expenses.toLocaleString()}</td>
                  <td className={`py-3 px-4 font-semibold ${r.profit >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{r.profit.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}