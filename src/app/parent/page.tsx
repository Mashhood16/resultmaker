import prisma from "@/lib/prisma";
import { getParentSession, normalizePhoneTail } from "@/lib/parent-auth";
import { parentLogoutAction, switchParentChildAction } from "./actions";
import { ParentLoginForm } from "./parent-login-form";
import { ParentFeedbackForm } from "./feedback-form";
import { ThemeToggle } from "@/components/theme-toggle";
import Link from "next/link";
import {
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  LogOut,
  MessageSquare,
  XCircle,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ParentPortalPage() {
  const session = getParentSession();

  if (!session) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 gap-6">
        <ParentLoginForm />
        <Link href="/login" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
          School or Teacher Sign In →
        </Link>
      </div>
    );
  }

  const student = await prisma.student.findUnique({
    where: { id: session.studentId },
    include: {
      class: {
        include: {
          school: {
            select: {
              id: true,
              name: true,
              logoUrl: true,
              primaryColor: true,
              tagline: true,
            },
          },
        },
      },
      scores: {
        include: { subject: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 40,
      },
      attendanceRecords: {
        orderBy: { date: "desc" },
        take: 30,
      },
      whatsappMessages: {
        where: {
          OR: [
            { status: "SENT" },
            { fallbackStatus: "SENT" },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 15,
      },
    },
  });

  if (
    !student ||
    !student.fatherPhone ||
    normalizePhoneTail(student.fatherPhone) !== session.phoneTail
  ) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 gap-4">
        <ParentLoginForm />
      </div>
    );
  }

  // Find siblings sharing the same phone number at this school
  const schoolStudentsWithPhone = await prisma.student.findMany({
    where: {
      class: { schoolId: student.class.schoolId },
      fatherPhone: { not: null },
    },
    select: {
      id: true,
      name: true,
      fatherPhone: true,
      class: { select: { name: true } },
    },
  });
  const siblings = schoolStudentsWithPhone.filter(
    (s) => s.fatherPhone && normalizePhoneTail(s.fatherPhone) === session.phoneTail
  );

  const presentScores = student.scores.filter((s) => !s.isAbsent);
  const avgPercentage =
    presentScores.length > 0
      ? (presentScores.reduce((acc, s) => acc + s.percentage, 0) / presentScores.length).toFixed(1)
      : "—";

  const presentDays = student.attendanceRecords.filter((a) => a.status === "PRESENT").length;
  const lateDays = student.attendanceRecords.filter((a) => a.status === "LATE").length;
  const absentDays = student.attendanceRecords.filter((a) => a.status === "ABSENT").length;

  const school = student.class.school;
  const accent = school.primaryColor || "#4f46e5";

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border bg-card/70 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-foreground overflow-hidden"
              style={{ backgroundColor: accent }}
            >
              {school.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={school.logoUrl} alt={school.name} className="w-full h-full object-cover" />
              ) : (
                school.name.slice(0, 1).toUpperCase()
              )}
            </div>
            <div>
              <div className="font-bold text-foreground text-sm sm:text-base">{school.name}</div>
              <div className="text-xs text-muted-foreground">
                {school.tagline || "Parent Portal"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {siblings.length > 1 && (
              <form action={switchParentChildAction} className="flex items-center gap-1.5">
                <select
                  name="studentId"
                  defaultValue={student.id}
                  className="px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground"
                >
                  {siblings.map((sib) => (
                    <option key={sib.id} value={sib.id}>
                      {sib.name} ({sib.class.name})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="px-2.5 py-1.5 rounded-lg bg-accent hover:bg-accent/80 text-foreground text-xs font-medium"
                >
                  Switch
                </button>
              </form>
            )}

            <ThemeToggle />

            <form action={parentLogoutAction}>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-accent hover:bg-accent/80 text-foreground text-xs font-semibold flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {/* Student Summary Card */}
        <section className="bg-card/70 border border-border rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-indigo-400 font-semibold">
              Student Overview
            </div>
            <h1 className="text-2xl font-bold text-foreground mt-1">{student.name}</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {student.class.name}
              {student.section ? ` • Section ${student.section}` : ""}
              {student.rollNumber ? ` • Roll #${student.rollNumber}` : ""}
              {student.studyGroup ? ` • Group ${student.studyGroup}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`/public/leaderboard/${student.classId}/materials`}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <BookOpen className="w-4 h-4" />
              Study Materials
            </Link>
            <Link
              href={`/public/leaderboard/${student.classId}/homework`}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <ClipboardList className="w-4 h-4" />
              Homework
            </Link>
            <Link
              href={`/public/leaderboard/${student.classId}/syllabus`}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <FileText className="w-4 h-4" />
              Syllabus
            </Link>
          </div>
        </section>

        {/* KPI Cards */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-card/70 border border-border">
            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-indigo-400" />
              Average Score
            </div>
            <div className="text-2xl font-bold text-foreground mt-1">
              {avgPercentage === "—" ? "—" : `${avgPercentage}%`}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
            <div className="text-xs text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Present (30d)
            </div>
            <div className="text-2xl font-bold text-foreground mt-1">{presentDays}</div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
            <div className="text-xs text-amber-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Late (30d)
            </div>
            <div className="text-2xl font-bold text-foreground mt-1">{lateDays}</div>
          </div>

          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20">
            <div className="text-xs text-rose-300 flex items-center gap-1.5">
              <XCircle className="w-3.5 h-3.5" />
              Absent (30d)
            </div>
            <div className="text-2xl font-bold text-foreground mt-1">{absentDays}</div>
          </div>
        </section>

        {/* Test Results */}
        <section className="bg-card/70 border border-border rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-border flex items-center gap-2">
            <Award className="w-4 h-4 text-indigo-400" />
            <h2 className="font-semibold text-foreground text-sm">Recent Test Results</h2>
          </div>
          {student.scores.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">No test scores recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border bg-background/60 text-xs uppercase text-muted-foreground">
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4">Test</th>
                    <th className="py-3 px-4">Marks</th>
                    <th className="py-3 px-4">Percentage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {student.scores.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 px-4 font-medium text-foreground">{s.subject.name}</td>
                      <td className="py-3 px-4 text-foreground">{s.testName}</td>
                      <td className="py-3 px-4 text-foreground">
                        {s.isAbsent ? (
                          <span className="text-rose-400 font-semibold">ABSENT</span>
                        ) : (
                          `${s.marksObtained} / ${s.totalMarks}`
                        )}
                      </td>
                      <td className="py-3 px-4 font-semibold text-indigo-300">
                        {s.isAbsent ? "—" : `${s.percentage}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Attendance + Recent Alerts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-card/70 border border-border rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-border flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-emerald-400" />
              <h2 className="font-semibold text-foreground text-sm">Daily Attendance Log</h2>
            </div>
            {student.attendanceRecords.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-sm">
                No attendance records yet.
              </div>
            ) : (
              <div className="divide-y divide-border max-h-80 overflow-y-auto">
                {student.attendanceRecords.map((a) => (
                  <div key={a.id} className="px-5 py-3 flex items-center justify-between text-xs">
                    <span className="text-foreground">
                      {new Date(a.date).toLocaleDateString('en-GB')}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-semibold ${
                        a.status === "PRESENT"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : a.status === "LATE"
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-rose-500/15 text-rose-300"
                      }`}
                    >
                      {a.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-card/70 border border-border rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-border flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-green-400" />
              <h2 className="font-semibold text-foreground text-sm">Recent School Messages</h2>
            </div>
            {student.whatsappMessages.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-sm">
                No messages logged yet.
              </div>
            ) : (
              <div className="divide-y divide-border max-h-80 overflow-y-auto">
                {student.whatsappMessages.map((m) => (
                  <div key={m.id} className="p-4 space-y-1 text-xs">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>{new Date(m.createdAt).toLocaleString('en-GB')}</span>
                      <span className="uppercase font-semibold text-foreground">
                        {m.fallbackStatus === "SENT" ? m.fallbackChannel : m.status}
                      </span>
                    </div>
                    <p className="text-foreground whitespace-pre-wrap leading-relaxed">
                      {m.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Parent feedback */}
        <section className="bg-card/70 border border-border rounded-2xl p-6">
          <ParentFeedbackForm />
        </section>
      </main>
    </div>
  );
}
