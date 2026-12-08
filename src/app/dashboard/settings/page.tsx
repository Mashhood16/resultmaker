import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { SchoolSettingsForm } from "./settings-form";

export const dynamic = "force-dynamic";

export default async function SchoolSettingsPage() {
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
      secondaryColor: true,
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
        <h1 className="text-2xl font-bold text-foreground">School Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">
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
          secondaryColor: school.secondaryColor,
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
