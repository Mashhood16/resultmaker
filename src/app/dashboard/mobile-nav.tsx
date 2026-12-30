'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Users,
  FileText,
  UploadCloud,
  Settings,
  BookOpen,
  UserCircle,
  Building2,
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
  X,
  MoreHorizontal
} from "lucide-react";

const primaryItems = [
  { name: "Overview", href: "/dashboard", icon: LayoutDashboard, exact: true, roles: ["admin", "school", "teacher"], feature: "overview" },
  { name: "Roster", href: "/dashboard/roster", icon: Users, roles: ["admin", "school", "teacher"], feature: "roster" },
  { name: "Attendance", href: "/dashboard/attendance", icon: QrCode, roles: ["admin", "school", "teacher"], feature: "attendance" },
  { name: "Manage", href: "/dashboard/uploads", icon: UploadCloud, roles: ["admin", "school", "teacher"], feature: "uploads" },
];

const allItems = [
  { name: "Overview", href: "/dashboard", icon: LayoutDashboard, exact: true, roles: ["admin", "school", "teacher"] },
  { name: "Student Roster", href: "/dashboard/roster", icon: Users, roles: ["admin", "school", "teacher"] },
  { name: "Attendance (QR)", href: "/dashboard/attendance", icon: QrCode, roles: ["admin", "school", "teacher"] },
  { name: "Manage Data", href: "/dashboard/uploads", icon: UploadCloud, roles: ["admin", "school", "teacher"] },
  { name: "Result Wizard", href: "/dashboard/wizard", icon: FileText, roles: ["admin", "school", "teacher"] },
  { name: "Data Export", href: "/dashboard/export", icon: Download, roles: ["admin", "school"] },
  { name: "ID Cards", href: "/dashboard/id-cards", icon: IdCard, roles: ["admin", "school", "teacher"] },
  { name: "Grading Scale", href: "/dashboard/grading", icon: Award, roles: ["admin", "school"] },
  { name: "Feedback", href: "/dashboard/feedback", icon: Star, roles: ["admin", "school", "teacher"] },
  { name: "Term Marks", href: "/dashboard/term-marks", icon: FileText, roles: ["admin", "school", "teacher"] },
  { name: "Staff", href: "/dashboard/staff", icon: Users, roles: ["admin", "school"] },
  { name: "Staff Attendance", href: "/dashboard/staff-attendance", icon: Clock, roles: ["admin", "school", "teacher"] },
  { name: "Payroll", href: "/dashboard/payroll", icon: Wallet, roles: ["admin", "school"] },
  { name: "Users", href: "/dashboard/users", icon: UserCircle, roles: ["admin", "school", "teacher"] },
  { name: "Admissions", href: "/dashboard/admissions", icon: UserPlus, roles: ["admin", "school"] },
  { name: "Lesson Plans", href: "/dashboard/lesson-plans", icon: BookOpen, roles: ["admin", "school", "teacher"] },
  { name: "Syllabus", href: "/dashboard/syllabus", icon: FileText, roles: ["admin", "school", "teacher"] },
  { name: "Class Tests", href: "/dashboard/class-tests", icon: ClipboardList, roles: ["admin", "school", "teacher"] },
  { name: "Homework", href: "/dashboard/homework", icon: ClipboardList, roles: ["admin", "school", "teacher"] },
  { name: "Materials", href: "/dashboard/materials", icon: FileText, roles: ["admin", "school", "teacher"] },
  { name: "Templates", href: "/dashboard/templates", icon: FileText, roles: ["admin", "school", "teacher"] },
  { name: "Fees", href: "/dashboard/fees", icon: Receipt, roles: ["admin", "school"] },
  { name: "Finance (P&L)", href: "/dashboard/finance", icon: BarChart3, roles: ["admin", "school"] },
  { name: "Branches", href: "/dashboard/branches", icon: Building2, roles: ["admin", "school"] },
  { name: "Class Settings", href: "/dashboard/class-settings", icon: Settings2, roles: ["admin", "school"] },
];

export function MobileNav({ role, disabledFeatures = [] }: { role: string; disabledFeatures?: string[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const FEATURE_BY_HREF: Record<string, string> = {
    '/dashboard': 'overview', '/dashboard/roster': 'roster', '/dashboard/attendance': 'attendance',
    '/dashboard/uploads': 'uploads', '/dashboard/wizard': 'wizard', '/dashboard/export': 'export',
    '/dashboard/id-cards': 'id_cards', '/dashboard/grading': 'grading', '/dashboard/feedback': 'feedback',
    '/dashboard/staff': 'staff', '/dashboard/staff-attendance': 'staff_attendance', '/dashboard/payroll': 'payroll',
    '/dashboard/users': 'users', '/dashboard/admissions': 'admissions', '/dashboard/lesson-plans': 'lesson_plans',
    '/dashboard/syllabus': 'syllabus', '/dashboard/class-tests': 'class_tests', '/dashboard/homework': 'homework', '/dashboard/fees': 'fees',
    '/dashboard/finance': 'finance', '/dashboard/branches': 'branches', '/dashboard/class-settings': 'class_settings',
    '/dashboard/term-marks': 'term_marks', '/dashboard/materials': 'materials', '/dashboard/analytics': 'analytics',
    '/dashboard/templates': 'templates', '/dashboard/whatsapp-queue': 'whatsapp',
  };
  const filteredAll = allItems.filter((i) => i.roles.includes(role) && !disabledFeatures.includes(FEATURE_BY_HREF[i.href] || ''));
  const filteredPrimary = primaryItems.filter((i) => i.roles.includes(role) && !disabledFeatures.includes(FEATURE_BY_HREF[i.href] || ''));

  return (
    <>
      <div className="md:hidden fixed bottom-0 left-0 right-0 border-t border-border bg-background/80 backdrop-blur-xl z-50 pb-4">
        <nav className="flex justify-between items-center px-1 py-2 w-full max-w-full overflow-hidden">
          {filteredPrimary.map((item) => {
            const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 p-1 flex-1 min-w-0 rounded-xl transition-all duration-300 ${
                  isActive ? "text-primary scale-110" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <item.icon className={`w-5 h-5 ${isActive ? "drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]" : ""}`} />
                <span className={`text-[10px] font-medium ${isActive ? "font-bold" : ""}`}>{item.name}</span>
              </Link>
            );
          })}
          <button
            onClick={() => setOpen(true)}
            className="flex flex-col items-center justify-center gap-1 p-1 flex-1 min-w-0 rounded-xl text-muted-foreground hover:text-foreground"
          >
            <MoreHorizontal className="w-5 h-5" />
            <span className="text-[10px] font-medium">More</span>
          </button>
        </nav>
      </div>

      {open && (
        <div className="md:hidden fixed inset-0 z-[60] bg-background/80 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div
            className="absolute bottom-0 left-0 right-0 max-h-[75vh] overflow-y-auto bg-card border-t border-border rounded-t-2xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-foreground">All Modules</h3>
              <button onClick={() => setOpen(false)} className="p-1 rounded-lg hover:bg-accent/50">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {filteredAll.map((item) => {
                const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`flex flex-col items-center justify-center gap-1 p-3 rounded-xl text-xs font-medium text-center transition-colors ${
                      isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                    }`}
                  >
                    <item.icon className="w-5 h-5 shrink-0" />
                    <span className="text-center leading-tight break-words">{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}