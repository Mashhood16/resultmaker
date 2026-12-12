import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { Navbar, SchoolNavbarBranding } from "@/components/navbar";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { hexToOklch } from "@/lib/color-utils";
import { unstable_cache } from "next/cache";
import { Analytics } from "@vercel/analytics/next";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

import { ThemeProvider } from "@/components/theme-provider";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com'),
  title: "CendroClass - School, College & Academy Management",
  description: "One platform for admissions, attendance, exams, fees, accounts, staff and parents.",
  openGraph: {
    title: "CendroClass - School, College & Academy Management",
    description: "One platform for admissions, attendance, exams, fees, accounts, staff and parents.",
    type: 'website',
    images: ['/icon.png'],
  },
  twitter: {
    card: 'summary',
    title: "CendroClass - School, College & Academy Management",
    description: "One platform for admissions, attendance, exams, fees, accounts, staff and parents.",
    images: ['/icon.png'],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();
  let avatarUrl: string | null = null;
  let schoolBranding: SchoolNavbarBranding | null = null;
  let disabledFeatures: string[] = [];

  const role = session?.user?.role;
  const schoolId =
    role === "school"
      ? session?.user?.id
      : role === "teacher" || role === "student"
      ? session?.user?.schoolId
      : undefined;

  const getCachedUserAvatar = unstable_cache(
    async (userId: string) => {
      const u = await prisma.user.findUnique({
        where: { id: userId },
        select: { avatarUrl: true },
      }).catch(() => null);
      return u?.avatarUrl || null;
    },
    ['user-avatar'],
    { revalidate: 300 }
  );

  const getCachedSchoolBranding = unstable_cache(
    async (sid: string) => {
      const s = await prisma.school.findUnique({
        where: { id: sid },
        select: { name: true, logoUrl: true, primaryColor: true, secondaryColor: true, disabledFeatures: true },
      }).catch(() => null);
      return s;
    },
    ['school-branding-layout'],
    { revalidate: 300 }
  );

  if (role === "teacher" && session?.user?.id) {
    avatarUrl = await getCachedUserAvatar(session.user.id);
  }

  if (schoolId) {
    const s = await getCachedSchoolBranding(schoolId);
    if (s) {
      schoolBranding = {
        name: s.name,
        logoUrl: s.logoUrl,
        primaryColor: s.primaryColor,
        secondaryColor: s.secondaryColor,
      };
      try {
        disabledFeatures = s.disabledFeatures ? JSON.parse(s.disabledFeatures) : [];
      } catch {
        disabledFeatures = [];
      }
      if (role === "school") {
        avatarUrl = s.logoUrl || null;
      }
    }
  }

  const primaryOklch = schoolBranding?.primaryColor ? hexToOklch(schoolBranding.primaryColor) : null;
  const secondaryOklch = schoolBranding?.secondaryColor ? hexToOklch(schoolBranding.secondaryColor) : null;

  const themeCssParts: string[] = [];
  if (primaryOklch || secondaryOklch) {
    themeCssParts.push(":root {");
    if (primaryOklch) {
      themeCssParts.push(`--primary: ${primaryOklch.css}; --ring: ${primaryOklch.css}; --sidebar-primary: ${primaryOklch.css}; --primary-foreground: ${primaryOklch.foregroundCss};`);
    }
    if (secondaryOklch) {
      themeCssParts.push(`--secondary: ${secondaryOklch.css}; --secondary-foreground: ${secondaryOklch.foregroundCss};`);
    }
    themeCssParts.push("}");

    themeCssParts.push(".dark {");
    if (primaryOklch) {
      themeCssParts.push(`--primary: ${primaryOklch.darkModeCss}; --ring: ${primaryOklch.darkModeCss}; --sidebar-primary: ${primaryOklch.darkModeCss}; --primary-foreground: ${primaryOklch.darkForegroundCss};`);
    }
    if (secondaryOklch) {
      themeCssParts.push(`--secondary: ${secondaryOklch.darkModeCss}; --secondary-foreground: ${secondaryOklch.darkForegroundCss};`);
    }
    themeCssParts.push("}");
  }
  const themeOverrideCss = themeCssParts.join("\n");

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.className} ${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground min-h-screen`}
      >
        {themeOverrideCss && (
          <style id="school-whitelabel-theme" dangerouslySetInnerHTML={{ __html: themeOverrideCss }} />
        )}
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <Navbar session={session} avatarUrl={avatarUrl} schoolBranding={schoolBranding} disabledFeatures={disabledFeatures} />
          {children}
          <Toaster theme="system" />
          <Analytics />
        </ThemeProvider>
      </body>
    </html>
  );
}
