import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { markStaffAttendanceAction } from "./actions";
import { EmptyState } from "@/components/empty-state";
import { Users } from "lucide-react";
import { ExportAttendanceButton } from "./export-button";

export const dynamic = "force-dynamic";

export default async function StaffAttendancePage({
  searchParams,
}: {
  searchParams: { date?: string };
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin") {
    redirect("/dashboard");
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) redirect("/dashboard");

  const dateStr = searchParams.date || new Date().toISOString().slice(0, 10);
  const d = new Date(dateStr + "T00:00:00Z");

  const staff = await prisma.staff.findMany({ where: { schoolId }, orderBy: { name: "asc" } });
  const records = await prisma.staffAttendance.findMany({
    where: { schoolId, date: d },
  });
  const byStaff = new Map(records.map((r) => [r.staffId, r.status]));

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Staff Attendance</h1>
          <p className="text-muted-foreground text-sm mt-1">Mark daily attendance for staff.</p>
        </div>
        <div className="flex items-center gap-2">
          <ExportAttendanceButton
            rows={staff.map((s) => ({ name: s.name, designation: s.designation, status: byStaff.get(s.id) || "PRESENT" }))}
            date={dateStr}
          />
          <form method="get" className="flex flex-wrap items-center gap-2">
          <input type="date" name="date" defaultValue={dateStr} className="px-3 py-2 rounded-xl bg-card border border-border text-foreground text-sm" />
          <button type="submit" className="px-3 py-2 rounded-xl bg-accent hover:bg-accent/80 text-foreground text-sm font-medium">Go</button>
        </form>
        </div>
      </div>

      {staff.length === 0 ? (
        <EmptyState icon={Users} title="No staff records yet" description="Add staff first to mark attendance." />
      ) : (
        <div className="bg-card/70 border border-border rounded-2xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase text-muted-foreground bg-background/60">
                <th className="py-3 px-4">Staff</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {staff.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 px-4 font-medium text-foreground">{s.name}</td>
                  <td className="py-3 px-4 text-muted-foreground">{s.designation || "—"}</td>
                  <td className="py-3 px-4">
                    <form action={markStaffAttendanceAction} className="flex items-center gap-2">
                      <input type="hidden" name="staffId" value={s.id} />
                      <input type="hidden" name="date" value={dateStr} />
                      <select name="status" defaultValue={byStaff.get(s.id) || "PRESENT"} className="px-2.5 py-1.5 rounded-lg bg-background border border-border text-foreground text-xs">
                        <option value="PRESENT">Present</option>
                        <option value="LATE">Late</option>
                        <option value="ABSENT">Absent</option>
                      </select>
                      <button type="submit" className="px-3 py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-semibold">
                        Save
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}