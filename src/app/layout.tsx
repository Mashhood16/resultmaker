import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { Navbar } from "@/components/navbar";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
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
  title: "CendroClass - Academic Result Management",
  description: "Advanced result generation, PDF reports, and student leaderboards.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();
  let avatarUrl: string | null = null;
  if (session?.user?.role === "teacher") {
    const u = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { avatarUrl: true },
    }).catch(() => null);
    avatarUrl = u?.avatarUrl || null;
  } else if (session?.user?.role === "school") {
    const s = await prisma.school.findUnique({
      where: { id: session.user.id },
      select: { logoUrl: true },
    }).catch(() => null);
    avatarUrl = s?.logoUrl || null;
  }

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.className} ${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground min-h-screen`}
      >
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <Navbar session={session} avatarUrl={avatarUrl} />
          {children}
          <Toaster theme="system" />
          <Analytics />
        </ThemeProvider>
      </body>
    </html>
  );
}
