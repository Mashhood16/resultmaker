"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

const FEATURE_ROUTE_MAP: { prefix: string; feature: string }[] = [
  { prefix: "/dashboard/roster", feature: "roster" },
  { prefix: "/dashboard/attendance", feature: "attendance" },
  { prefix: "/dashboard/uploads", feature: "uploads" },
  { prefix: "/dashboard/wizard", feature: "wizard" },
  { prefix: "/dashboard/export", feature: "export" },
  { prefix: "/dashboard/id-cards", feature: "id_cards" },
  { prefix: "/dashboard/grading", feature: "grading" },
  { prefix: "/dashboard/feedback", feature: "feedback" },
  { prefix: "/dashboard/staff", feature: "staff" },
  { prefix: "/dashboard/staff-attendance", feature: "staff_attendance" },
  { prefix: "/dashboard/payroll", feature: "payroll" },
  { prefix: "/dashboard/users", feature: "users" },
  { prefix: "/dashboard/admissions", feature: "admissions" },
  { prefix: "/dashboard/lesson-plans", feature: "lesson_plans" },
  { prefix: "/dashboard/syllabus", feature: "syllabus" },
  { prefix: "/dashboard/class-tests", feature: "class_tests" },
  { prefix: "/dashboard/homework", feature: "homework" },
  { prefix: "/dashboard/fees", feature: "fees" },
  { prefix: "/dashboard/finance", feature: "finance" },
  { prefix: "/dashboard/branches", feature: "branches" },
  { prefix: "/dashboard/class-settings", feature: "class_settings" },
  { prefix: "/dashboard/term-marks", feature: "term_marks" },
  { prefix: "/dashboard/materials", feature: "materials" },
  { prefix: "/dashboard/analytics", feature: "analytics" },
  { prefix: "/dashboard/templates", feature: "templates" },
  { prefix: "/dashboard/whatsapp-queue", feature: "whatsapp" },
];

export function FeatureGuard({ disabledFeatures }: { disabledFeatures: string[] }) {
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (!disabledFeatures || disabledFeatures.length === 0) return;
    const match = FEATURE_ROUTE_MAP.find((m) => pathname.startsWith(m.prefix));
    if (match && disabledFeatures.includes(match.feature)) {
      router.replace("/dashboard");
    }
  }, [pathname, disabledFeatures, router]);
  return null;
}