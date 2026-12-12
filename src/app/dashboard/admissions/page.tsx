import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { AdmissionsClient } from "./admissions-client";
import { ExportApplicantsButton } from "./export-button";
import { EmptyState } from "@/components/empty-state";
import { UserPlus } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdmissionsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "school" && session.user.role !== "admin") redirect("/dashboard");
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) redirect("/dashboard");

  const applicants = await prisma.applicant.findMany({ where: { schoolId }, orderBy: { createdAt: "desc" } });

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Admission Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Track applicants and enrollment status.</p>
        </div>
        <ExportApplicantsButton rows={applicants.map((a) => ({ name: a.name, fatherName: a.fatherName, phone: a.phone, classApplied: a.classApplied, status: a.status }))} />
      </div>
      <AdmissionsClient applicants={applicants.map((a) => ({
        id: a.id,
        name: a.name,
        fatherName: a.fatherName,
        phone: a.phone,
        classApplied: a.classApplied,
        status: a.status,
        notes: a.notes,
      }))} />
    </div>
  );
}