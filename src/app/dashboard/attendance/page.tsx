import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { AttendanceClient } from "./attendance-client";

export const dynamic = "force-dynamic";

export default async function AttendancePage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const role = session.user.role;
  if (role !== "school" && role !== "teacher" && role !== "admin") {
    redirect("/dashboard");
  }

  const schoolId = role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) {
    redirect("/dashboard");
  }

  const classes = await prisma.class.findMany({
    where: {
      schoolId,
      ...(role === "teacher" ? { id: { in: session.user.classIds || [] } } : {}),
    },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Daily Attendance (QR Check-in)</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Scan student QR badges with a phone camera or barcode scanner, or mark daily roll call manually.
        </p>
      </div>

      <AttendanceClient classes={classes} />
    </div>
  );
}
