import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { ShieldCheck, Clock } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AuditLogsPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const role = session.user.role;
  if (role !== "school" && role !== "admin") {
    redirect("/dashboard");
  }

  const schoolId = role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) {
    redirect("/dashboard");
  }

  const logs = await prisma.auditLog.findMany({
    where: { schoolId },
    orderBy: { createdAt: "desc" },
    take: 150,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-indigo-400" />
            Audit Log
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Recent grade changes, score deletions, WhatsApp sends, and school configuration updates.
          </p>
        </div>
        <span className="text-xs font-medium text-muted-foreground bg-card border border-border px-3 py-1.5 rounded-lg">
          Showing latest {logs.length} events
        </span>
      </div>

      <div className="bg-card/70 border border-border rounded-xl overflow-hidden">
        {logs.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground">
            No audit events recorded yet. Grade edits, deletions, and WhatsApp sends will appear here automatically.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-background/60 text-muted-foreground text-xs uppercase tracking-wider">
                  <th className="py-3 px-4">When</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-accent/30 transition-colors">
                    <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                        {new Date(log.createdAt).toLocaleString('en-GB')}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-foreground">{log.actorName}</div>
                      <div className="text-xs text-muted-foreground capitalize">{log.actorRole}</div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
