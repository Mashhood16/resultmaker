import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { isSafepayConfigured } from "@/lib/billing";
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
      billingProvider: true,
      paymentReference: true,
      currentPeriodEnd: true,
      billingPayments: {
        orderBy: { createdAt: "desc" },
        take: 10,
      },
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
          Manage school branding, WhatsApp sender identity, message templates, and PKR subscription billing.
        </p>
      </div>

      <SchoolSettingsForm
        school={{
          id: school.id,
          name: school.name,
          senderName: school.senderName,
          logoUrl: school.logoUrl,
          primaryColor: school.primaryColor,
          tagline: school.tagline,
          planTier: school.planTier,
          subscriptionStatus: school.subscriptionStatus,
          billingProvider: school.billingProvider,
          currentPeriodEnd: school.currentPeriodEnd
            ? school.currentPeriodEnd.toISOString()
            : null,
        }}
        recentPayments={school.billingPayments.map((p) => ({
          id: p.id,
          planTier: p.planTier,
          amountPkr: p.amountPkr,
          method: p.method,
          reference: p.reference,
          status: p.status,
          createdAt: p.createdAt.toISOString(),
        }))}
        safepayConfigured={isSafepayConfigured()}
        billingBanner={searchParams?.billing || null}
        raastInfo={{
          iban: process.env.NEXT_PUBLIC_PK_IBAN || "",
          accountTitle: process.env.NEXT_PUBLIC_PK_ACCOUNT_TITLE || "",
          jazzcash: process.env.NEXT_PUBLIC_PK_JAZZCASH || "",
          easypaisa: process.env.NEXT_PUBLIC_PK_EASYPAISA || "",
        }}
      />
    </div>
  );
}
