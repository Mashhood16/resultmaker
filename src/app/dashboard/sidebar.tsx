"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FileText,
  UploadCloud,
  LogOut,
  Settings,
  BookOpen,
  UserCircle,
  Building2,
  ShieldCheck,
  QrCode,
  Download,
  IdCard,
  Award,
  Star,
  Clock,
  Wallet,
  Receipt,
  BarChart3,
  Settings2,
  UserPlus,
  ClipboardList,
  ChevronDown
} from "lucide-react";
import { useState } from "react";
import { signOut } from "next-auth/react";

type NavItem = { name: string; href: string; icon: any; exact?: boolean; roles: string[]; group: string; feature: string };

const navItems: NavItem[] = [
  { name: "Overview", href: "/dashboard", icon: LayoutDashboard, exact: true, roles: ["admin", "school", "teacher"], group: "Main", feature: "overview" },
  { name: "Student Roster", href: "/dashboard/roster", icon: Users, roles: ["admin", "school", "teacher"], group: "Academics", feature: "roster" },
  { name: "Attendance (QR)", href: "/dashboard/attendance", icon: QrCode, roles: ["admin", "school", "teacher"], group: "Academics", feature: "attendance" },
  { name: "Manage Data", href: "/dashboard/uploads", icon: UploadCloud, roles: ["admin", "school", "teacher"], group: "Academics", feature: "uploads" },
  { name: "Result Wizard", href: "/dashboard/wizard", icon: FileText, roles: ["admin", "school", "teacher"], group: "Academics", feature: "wizard" },
  { name: "Data Export", href: "/dashboard/export", icon: Download, roles: ["admin", "school"], group: "Academics", feature: "export" },
  { name: "ID Cards", href: "/dashboard/id-cards", icon: IdCard, roles: ["admin", "school", "teacher"], group: "Academics", feature: "id_cards" },
  { name: "Grading Scale", href: "/dashboard/grading", icon: Award, roles: ["admin", "school"], group: "Academics", feature: "grading" },
  { name: "Feedback", href: "/dashboard/feedback", icon: Star, roles: ["admin", "school", "teacher"], group: "Academics", feature: "feedback" },
  { name: "Term Marks", href: "/dashboard/term-marks", icon: FileText, roles: ["admin", "school", "teacher"], group: "Academics", feature: "term_marks" },
  { name: "Staff", href: "/dashboard/staff", icon: Users, roles: ["admin", "school"], group: "People", feature: "staff" },
  { name: "Staff Attendance", href: "/dashboard/staff-attendance", icon: Clock, roles: ["admin", "school", "teacher"], group: "People", feature: "staff_attendance" },
  { name: "Payroll", href: "/dashboard/payroll", icon: Wallet, roles: ["admin", "school"], group: "People", feature: "payroll" },
  { name: "Users", href: "/dashboard/users", icon: UserCircle, roles: ["admin", "school", "teacher"], group: "People", feature: "users" },
  { name: "Admissions", href: "/dashboard/admissions", icon: UserPlus, roles: ["admin", "school"], group: "People", feature: "admissions" },
  { name: "Lesson Plans", href: "/dashboard/lesson-plans", icon: BookOpen, roles: ["admin", "school", "teacher"], group: "Content", feature: "lesson_plans" },
  { name: "Syllabus", href: "/dashboard/syllabus", icon: FileText, roles: ["admin", "school", "teacher"], group: "Content", feature: "syllabus" },
  { name: "Class Tests", href: "/dashboard/class-tests", icon: ClipboardList, roles: ["admin", "school", "teacher"], group: "Content", feature: "class_tests" },
  { name: "Homework", href: "/dashboard/homework", icon: ClipboardList, roles: ["admin", "school", "teacher"], group: "Content", feature: "homework" },
  { name: "Materials", href: "/dashboard/materials", icon: FileText, roles: ["admin", "school", "teacher"], group: "Content", feature: "materials" },
  { name: "Fees", href: "/dashboard/fees", icon: Receipt, roles: ["admin", "school"], group: "Finance", feature: "fees" },
  { name: "Finance (P&L)", href: "/dashboard/finance", icon: BarChart3, roles: ["admin", "school"], group: "Finance", feature: "finance" },
  { name: "Branches", href: "/dashboard/branches", icon: Building2, roles: ["admin", "school"], group: "Settings", feature: "branches" },
  { name: "Class Settings", href: "/dashboard/class-settings", icon: Settings2, roles: ["admin", "school"], group: "Settings", feature: "class_settings" },
  { name: "Templates", href: "/dashboard/templates", icon: FileText, roles: ["admin", "school", "teacher"], group: "Settings", feature: "templates" },
];

const GROUP_ORDER = ["Main", "Academics", "People", "Content", "Finance", "Settings"];

export function Sidebar({ role, disabledFeatures = [] }: { role: string; disabledFeatures?: string[] }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const filtered = navItems.filter((item) => item.roles.includes(role) && !disabledFeatures.includes(item.feature));

  return (
    <aside className="w-64 h-[calc(100vh-4rem)] border-r border-border bg-card/30 backdrop-blur-md flex flex-col justify-between sticky top-16 hidden md:flex">
      <div className="p-6 overflow-y-auto">
        <h2 className="text-xs font-black text-muted-foreground uppercase tracking-widest mb-6">Dashboard</h2>
        <nav className="space-y-4">
          {GROUP_ORDER.map((group) => {
            const items = filtered.filter((i) => i.group === group);
            if (items.length === 0) return null;
            const isCollapsed = collapsed[group];
            return (
              <div key={group}>
                {group !== "Main" && (
                  <button
                    onClick={() => setCollapsed((c) => ({ ...c, [group]: !c[group] }))}
                    className="flex items-center justify-between w-full text-[10px] font-black text-muted-foreground/70 uppercase tracking-widest mb-2 hover:text-muted-foreground"
                  >
                    {group}
                    <ChevronDown className={`w-3 h-3 transition-transform ${isCollapsed ? "-rotate-90" : ""}`} />
                  </button>
                )}
                {!isCollapsed && (
                  <div className="space-y-1">
                    {items.map((item) => {
                      const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                      return (
                        <Link
                          key={item.name}
                          href={item.href}
                          className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-300 font-medium text-sm ${
                            isActive
                              ? "bg-primary/10 text-primary border border-primary/20 shadow-sm"
                              : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                          }`}
                        >
                          <item.icon className={`w-4 h-4 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
                          {item.name}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      <div className="p-6 border-t border-border">
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="flex w-full items-center gap-3 px-4 py-3 rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors font-medium text-sm"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}