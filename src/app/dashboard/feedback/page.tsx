import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Star } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function FeedbackPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "school" && session.user.role !== "teacher" && session.user.role !== "admin") {
    redirect("/dashboard");
  }
  const schoolId = session.user.role === "school" ? session.user.id : session.user.schoolId;
  if (!schoolId) redirect("/dashboard");

  const feedback = await prisma.feedback.findMany({
    where: { schoolId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const avg = feedback.length
    ? (feedback.reduce((a, f) => a + f.rating, 0) / feedback.length).toFixed(1)
    : "—";

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Parent Feedback & Ratings</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Average rating: <span className="font-semibold text-foreground">{avg}</span> ({feedback.length} responses)
          </p>
        </div>
      </div>

      {feedback.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground bg-card/40 rounded-3xl border border-border border-dashed">
          No feedback received yet.
        </div>
      ) : (
        <div className="space-y-3">
          {feedback.map((f) => (
            <div key={f.id} className="bg-card/70 border border-border rounded-2xl p-5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`w-4 h-4 ${f.rating >= n ? "text-amber-400 fill-amber-400" : "text-muted-foreground"}`}
                    />
                  ))}
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(f.createdAt).toLocaleDateString("en-GB")}
                </span>
              </div>
              {f.authorName && <div className="text-xs font-semibold text-foreground mb-1">{f.authorName}</div>}
              {f.comment && <p className="text-sm text-muted-foreground leading-relaxed">{f.comment}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}