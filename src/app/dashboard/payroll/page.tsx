import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { generatePayrollAction } from "./actions";
import { PayslipButton } from "./payslip-button";
import { PayrollBulkButton } from "./bulk-button";
import { EmptyState } from "@/components/empty-state";
import { Wallet } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PayrollPage({ searchParams }: { searchParams: { month?: string } }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "school" && session.user.role !== "admin") redirect("/dashboard");
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) redirect("/dashboard");

  const month = searchParams.month || new Date().toISOString().slice(0, 7);

  const staff = await prisma.staff.findMany({ where: { schoolId }, orderBy: { name: "asc" } });
  const records = await prisma.payrollRecord.findMany({
    where: { schoolId, month },
    orderBy: { createdAt: "asc" },
  });
  const staffById = new Map(staff.map((s) => [s.id, s]));

  const total = records.reduce((a, r) => a + r.netAmount, 0);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Payroll System</h1>
          <p className="text-muted-foreground text-sm mt-1">Generate monthly payroll for staff.</p>
        </div>
        <form method="get" className="flex flex-wrap items-center gap-2">
          <input type="month" name="month" defaultValue={month} className="px-3 py-2 rounded-xl bg-card border border-border text-foreground text-sm" />
          <button type="submit" className="px-3 py-2 rounded-xl bg-accent hover:bg-accent/80 text-foreground text-sm font-medium">View</button>
        </form>
        <PayrollBulkButton
          month={month}
          rows={records.map((r) => ({
            staffName: staffById.get(r.staffId)?.name || r.staffId,
            designation: staffById.get(r.staffId)?.designation || null,
            baseSalary: r.baseSalary,
            deductions: r.deductions,
            netAmount: r.netAmount,
            status: r.status,
          }))}
        />
      </div>

      <form action={generatePayrollAction} className="flex items-center gap-3">
        <input type="hidden" name="month" value={month} />
        <button type="submit" className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-semibold">
          Generate Payroll for {month}
        </button>
        <span className="text-xs text-muted-foreground">Creates draft records for staff with salaries (skips existing).</span>
      </form>

      {records.length === 0 ? (
        <EmptyState icon={Wallet} title={`No payroll records for ${month}`} description="Generate payroll above to create draft records." />
      ) : (
        <>
          <div className="bg-card/70 border border-border rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase text-muted-foreground bg-background/60">
                  <th className="py-3 px-4">Staff</th>
                  <th className="py-3 px-4">Designation</th>
                  <th className="py-3 px-4">Base Salary</th>
                  <th className="py-3 px-4">Deductions</th>
                  <th className="py-3 px-4">Net Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-4 font-medium text-foreground">{staffById.get(r.staffId)?.name || r.staffId}</td>
                    <td className="py-3 px-4 text-muted-foreground">{staffById.get(r.staffId)?.designation || "—"}</td>
                    <td className="py-3 px-4">{r.baseSalary.toLocaleString()}</td>
                    <td className="py-3 px-4">{r.deductions.toLocaleString()}</td>
                    <td className="py-3 px-4 font-semibold text-foreground">{r.netAmount.toLocaleString()}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300">{r.status}</span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <PayslipButton
                        staffName={staffById.get(r.staffId)?.name || r.staffId}
                        designation={staffById.get(r.staffId)?.designation || null}
                        month={r.month}
                        baseSalary={r.baseSalary}
                        deductions={r.deductions}
                        netAmount={r.netAmount}
                        status={r.status}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-border font-bold">
                  <td className="py-3 px-4" colSpan={4}>Total</td>
                  <td className="py-3 px-4 text-foreground">{total.toLocaleString()}</td>
                  <td />
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </div>
  );
}