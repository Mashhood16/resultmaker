import { ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { MobileNav } from "./mobile-nav";
import { FeatureGuard } from "./feature-guard";
import { auth, rawAuth } from "@/auth";
import { clearAdminImpersonatedSchoolId } from "@/lib/admin-impersonation";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { DashboardGuidedTour } from "@/components/dashboard-guided-tour";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  const role = session?.user?.role || "student"; // Default fallback
  const isImpersonating = Boolean(session?.user?.isSuperAdminImpersonating);

  const schoolId =
    role === "school"
      ? session?.user?.id
      : session?.user?.schoolId || session?.user?.id;
  let disabledFeatures: string[] = [];
  if (schoolId) {
    const sch = await prisma.school.findUnique({ where: { id: schoolId }, select: { disabledFeatures: true } });
    try {
      disabledFeatures = sch?.disabledFeatures ? JSON.parse(sch.disabledFeatures) : [];
    } catch {
      disabledFeatures = [];
    }
  }

  let impersonatedSchoolName = "";
  if (isImpersonating && session?.user?.id) {
    const sch = await prisma.school.findUnique({
      where: { id: session.user.id },
      select: { name: true },
    });
    impersonatedSchoolName = sch?.name || "School";
  }

  async function exitImpersonation() {
    "use server";
    const trueSession = await rawAuth();
    if (trueSession?.user?.role === "admin") {
      clearAdminImpersonatedSchoolId();
    }
    redirect("/admin");
  }

  return (
    <div className="flex flex-col min-h-[calc(100vh-4rem)] bg-background">
      {isImpersonating && (
        <div className="w-full bg-indigo-600 text-white px-4 py-2 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 z-50">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>Super Admin Mode — Managing: <strong>{impersonatedSchoolName}</strong></span>
          </div>
          <form action={exitImpersonation}>
            <button
              type="submit"
              className="px-3 py-1 rounded-lg bg-white text-indigo-700 hover:bg-indigo-50 font-bold text-xs transition-colors"
            >
              Exit to Super Admin
            </button>
          </form>
        </div>
      )}
      <div className="flex flex-1">
        <Sidebar role={role} disabledFeatures={disabledFeatures} />
        <main className="flex-1 overflow-x-hidden px-6 py-6 pb-24 md:pb-6">
          {children}
        </main>
        <MobileNav role={role} disabledFeatures={disabledFeatures} />
        <FeatureGuard disabledFeatures={disabledFeatures} />
      </div>
      <DashboardGuidedTour />
    </div>
  );
}
