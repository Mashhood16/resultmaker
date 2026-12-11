import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { ClassSettingsClient } from "./class-settings-client";

export const dynamic = "force-dynamic";

export default async function ClassSettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "school" && session.user.role !== "admin") redirect("/dashboard");
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) redirect("/dashboard");

  const [classes, branches] = await Promise.all([
    prisma.class.findMany({ where: { schoolId }, orderBy: { name: "asc" }, select: { id: true, name: true, branchId: true, shift: true, session: true } }),
    prisma.branch.findMany({ where: { schoolId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Class Settings (Branch / Shift / Session)</h1>
        <p className="text-muted-foreground text-sm mt-1">Assign branch, shift, and academic session to each class.</p>
      </div>
      <ClassSettingsClient classes={classes} branches={branches} />
    </div>
  );
}