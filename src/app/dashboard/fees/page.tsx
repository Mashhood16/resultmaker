import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { FeesClient } from "./fees-client";

export const dynamic = "force-dynamic";

export default async function FeesPage({ searchParams }: { searchParams: { classId?: string; month?: string } }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "school" && session.user.role !== "admin") redirect("/dashboard");
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) redirect("/dashboard");

  const classes = await prisma.class.findMany({ where: { schoolId }, orderBy: { name: "asc" }, select: { id: true, name: true } });
  const selectedClass = searchParams.classId || (classes[0]?.id ?? "");
  const month = searchParams.month || new Date().toISOString().slice(0, 7);

  const invoices = selectedClass
    ? await prisma.feeInvoice.findMany({ where: { schoolId, classId: selectedClass, month }, orderBy: { createdAt: "asc" } })
    : [];

  const students = await prisma.student.findMany({ where: { classId: selectedClass || undefined } });
  const studentMap = new Map(students.map((s) => [s.id, s.name]));

  const total = invoices.reduce((a, i) => a + i.amount, 0);
  const paid = invoices.filter((i) => i.status === "PAID").reduce((a, i) => a + i.amount, 0);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Fees & Invoices</h1>
          <p className="text-muted-foreground text-sm mt-1">Generate and track student fees.</p>
        </div>
        <form method="get" className="flex flex-wrap items-center gap-2">
          <select name="classId" defaultValue={selectedClass} className="px-3 py-2 rounded-xl bg-card border border-border text-foreground text-sm">
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input type="month" name="month" defaultValue={month} className="px-3 py-2 rounded-xl bg-card border border-border text-foreground text-sm" />
          <button type="submit" className="px-3 py-2 rounded-xl bg-accent hover:bg-accent/80 text-foreground text-sm font-medium">View</button>
        </form>
      </div>

      <FeesClient
        classId={selectedClass}
        month={month}
        invoices={invoices.map((i) => ({
          id: i.id,
          studentName: i.studentId ? studentMap.get(i.studentId) || i.studentId : "—",
          amount: i.amount,
          status: i.status,
        }))}
        total={total}
        paid={paid}
      />
    </div>
  );
}