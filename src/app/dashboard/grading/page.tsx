import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { GradingScaleForm } from "./grading-scale-form";

export const dynamic = "force-dynamic";

const DEFAULT_SCALE = JSON.stringify(
  [
    { min: 90, grade: "A+" },
    { min: 80, grade: "A" },
    { min: 70, grade: "B" },
    { min: 60, grade: "C" },
    { min: 50, grade: "D" },
    { min: 0, grade: "F" },
  ],
  null,
  2
);

export default async function GradingPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin") {
    redirect("/dashboard");
  }

  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) redirect("/dashboard");

  const school = await prisma.school.findUnique({
    where: { id: schoolId },
    select: { gradingScale: true },
  });

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Custom Grading Policy</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Define grade bands as JSON. Each band needs a numeric <code>min</code> (minimum percentage) and a string <code>grade</code>. Bands are matched from highest min downward.
        </p>
      </div>
      <GradingScaleForm
        initial={school?.gradingScale || ""}
        defaultScale={DEFAULT_SCALE}
      />
    </div>
  );
}