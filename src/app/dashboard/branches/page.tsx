import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { BranchesClient } from "./branches-client";
import { ExportBranchesButton } from "./export-button";

export const dynamic = "force-dynamic";

export default async function BranchesPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "school" && session.user.role !== "admin") redirect("/dashboard");
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) redirect("/dashboard");

  const branches = await prisma.branch.findMany({ where: { schoolId }, orderBy: { name: "asc" } });

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Multi-Branch Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage school branches.</p>
        </div>
        <ExportBranchesButton rows={branches.map((b) => ({ name: b.name, address: b.address }))} />
      </div>
      <BranchesClient branches={branches.map((b) => ({ id: b.id, name: b.name, address: b.address }))} />
    </div>
  );
}