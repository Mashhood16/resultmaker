import prisma from "@/lib/prisma";
import { getParentSession, normalizePhoneTail } from "@/lib/parent-auth";
import { parentLogoutAction, switchParentChildAction } from "./actions";
import { ParentLoginForm } from "./parent-login-form";
import Link from "next/link";
import {
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Clock,
  LogOut,
  MessageSquare,
  XCircle,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ParentPortalPage() {
  const session = getParentSession();

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4 gap-6">
        <ParentLoginForm />
        <Link href="/login" className="text-xs text-slate-400 hover:text-white transition-colors">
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
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4 gap-4">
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
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white overflow-hidden"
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
              <div className="font-bold text-white text-sm sm:text-base">{school.name}</div>
              <div className="text-xs text-slate-400">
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
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                >
                  {siblings.map((sib) => (
                    <option key={sib.id} value={sib.id}>
                      {sib.name} ({sib.class.name})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium"
                >
                  Switch
                </button>
              </form>
            )}

            <form action={parentLogoutAction}>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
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
        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-indigo-400 font-semibold">
              Student Overview
            </div>
            <h1 className="text-2xl font-bold text-white mt-1">{student.name}</h1>
            <p className="text-sm text-slate-400 mt-0.5">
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
          </div>
        </section>

        {/* KPI Cards */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-indigo-400" />
              Average Score
            </div>
            <div className="text-2xl font-bold text-white mt-1">
              {avgPercentage === "—" ? "—" : `${avgPercentage}%`}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
            <div className="text-xs text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Present (30d)
            </div>
            <div className="text-2xl font-bold text-white mt-1">{presentDays}</div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
            <div className="text-xs text-amber-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Late (30d)
            </div>
            <div className="text-2xl font-bold text-white mt-1">{lateDays}</div>
          </div>

          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20">
            <div className="text-xs text-rose-300 flex items-center gap-1.5">
              <XCircle className="w-3.5 h-3.5" />
              Absent (30d)
            </div>
            <div className="text-2xl font-bold text-white mt-1">{absentDays}</div>
          </div>
        </section>

        {/* Test Results */}
        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800 flex items-center gap-2">
            <Award className="w-4 h-4 text-indigo-400" />
            <h2 className="font-semibold text-white text-sm">Recent Test Results</h2>
          </div>
          {student.scores.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">No test scores recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4">Test</th>
                    <th className="py-3 px-4">Marks</th>
                    <th className="py-3 px-4">Percentage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {student.scores.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 px-4 font-medium text-white">{s.subject.name}</td>
                      <td className="py-3 px-4 text-slate-300">{s.testName}</td>
                      <td className="py-3 px-4 text-slate-300">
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
          <section className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-emerald-400" />
              <h2 className="font-semibold text-white text-sm">Daily Attendance Log</h2>
            </div>
            {student.attendanceRecords.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm">
                No attendance records yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-800/70 max-h-80 overflow-y-auto">
                {student.attendanceRecords.map((a) => (
                  <div key={a.id} className="px-5 py-3 flex items-center justify-between text-xs">
                    <span className="text-slate-300">
                      {new Date(a.date).toLocaleDateString()}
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

          <section className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-green-400" />
              <h2 className="font-semibold text-white text-sm">Recent School Messages</h2>
            </div>
            {student.whatsappMessages.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm">
                No messages logged yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-800/70 max-h-80 overflow-y-auto">
                {student.whatsappMessages.map((m) => (
                  <div key={m.id} className="p-4 space-y-1 text-xs">
                    <div className="flex items-center justify-between text-slate-400">
                      <span>{new Date(m.createdAt).toLocaleString()}</span>
                      <span className="uppercase font-semibold text-slate-300">
                        {m.fallbackStatus === "SENT" ? m.fallbackChannel : m.status}
                      </span>
                    </div>
                    <p className="text-slate-200 whitespace-pre-wrap leading-relaxed">
                      {m.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
