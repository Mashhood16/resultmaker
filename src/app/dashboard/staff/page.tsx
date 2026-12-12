import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { AddStaffForm, DeleteStaffButton } from "./staff-client";
import { ExportStaffButton } from "./export-button";
import { EmptyState } from "@/components/empty-state";
import { Users } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin") {
    redirect("/dashboard");
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) redirect("/dashboard");

  const staff = await prisma.staff.findMany({
    where: { schoolId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Staff Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage staff records and profiles.</p>
        </div>
        <ExportStaffButton rows={staff.map((s) => ({ name: s.name, designation: s.designation, phone: s.phone, email: s.email, salary: s.salary }))} />
      </div>

      <AddStaffForm />

      {staff.length === 0 ? (
        <EmptyState icon={Users} title="No staff records yet" description="Add staff above to get started." />
      ) : (
        <div className="bg-card/70 border border-border rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase text-muted-foreground bg-background/60">
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {staff.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 px-4 font-medium text-foreground">{s.name}</td>
                  <td className="py-3 px-4 text-muted-foreground">{s.designation || "—"}</td>
                  <td className="py-3 px-4 text-muted-foreground">{s.phone || "—"}</td>
                  <td className="py-3 px-4 text-muted-foreground">{s.email || "—"}</td>
                  <td className="py-3 px-4 text-right">
                    <DeleteStaffButton id={s.id} />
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