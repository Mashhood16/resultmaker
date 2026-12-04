import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { SchoolSettingsForm } from "./settings-form";

export const dynamic = "force-dynamic";

export default async function SchoolSettingsPage({
  searchParams,
}: {
  searchParams?: { billing?: string };
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.role !== "school") {
    redirect("/dashboard");
  }

  const school = await prisma.school.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      senderName: true,
      logoUrl: true,
      primaryColor: true,
      tagline: true,
      planTier: true,
      subscriptionStatus: true,
      stripeCustomerId: true,
      currentPeriodEnd: true,
    },
  });

  if (!school) {
    redirect("/dashboard");
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-white">School Settings</h1>
        <p className="text-slate-400 text-sm mt-1">
          Manage school branding, WhatsApp sender identity, message templates, and subscription billing.
        </p>
      </div>

      <SchoolSettingsForm
        school={{
          ...school,
          currentPeriodEnd: school.currentPeriodEnd
            ? school.currentPeriodEnd.toISOString()
            : null,
        }}
        stripeConfigured={Boolean(process.env.STRIPE_SECRET_KEY)}
        billingBanner={searchParams?.billing || null}
      />
    </div>
  );
}
