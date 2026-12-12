'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  LayoutDashboard,
  LogIn,
  ShieldAlert,
  LogOut,
  BookOpen,
  MessageSquareCode,
  Settings,
  Building2,
  ShieldCheck,
  UserCircle,
  Compass,
} from 'lucide-react'
import { Session } from 'next-auth'
import { signOut } from 'next-auth/react'
import { ThemeToggle } from '@/components/theme-toggle'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export interface SchoolNavbarBranding {
  name: string
  logoUrl?: string | null
  primaryColor?: string | null
  secondaryColor?: string | null
}

export function Navbar({
  session,
  avatarUrl = null,
  schoolBranding = null,
  disabledFeatures = [],
}: {
  session: Session | null
  avatarUrl?: string | null
  schoolBranding?: SchoolNavbarBranding | null
  disabledFeatures?: string[]
}) {
  const pathname = usePathname()
  const router = useRouter()
  const role = session?.user?.role
  const isStaff = role === 'school' || role === 'teacher'
  const isDashboard = pathname?.startsWith('/dashboard')
  const displayName = session?.user?.name || (role === 'school' ? 'School Admin' : 'Teacher')
  const brandName = schoolBranding?.name || 'CendroClass'
  const brandLogo = schoolBranding?.logoUrl || null

  // Parent portal has its own branded header
  if (pathname?.startsWith('/parent')) return null

  function openGuidedTour() {
    window.dispatchEvent(new CustomEvent('open-guided-tour'))
  }

  return (
    <nav className="border-b border-border bg-background/80 backdrop-blur-md sticky top-0 z-50">
      <div className="w-full px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        <Link href={isStaff ? '/dashboard' : '/'} className="flex items-center gap-2.5 group shrink-0">
          {brandLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brandLogo} alt={brandName} className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg object-cover border border-border" />
          ) : schoolBranding ? (
            <div
              className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg flex items-center justify-center text-white font-bold text-base shrink-0"
              style={{ backgroundColor: schoolBranding.primaryColor || '#4f46e5' }}
            >
              {brandName.slice(0, 1).toUpperCase()}
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/logo.png" alt="CendroClass Logo" className="h-10 sm:h-12 w-auto object-contain" />
          )}
          <span className="font-bold text-base sm:text-lg md:text-xl tracking-tight text-foreground group-hover:text-primary transition-colors truncate max-w-[100px] sm:max-w-[200px] md:max-w-none">
            {brandName}
          </span>
        </Link>

        <div className="flex items-center gap-2.5">
          {/* Dark / Light switch sits directly to the left of the profile icon */}
          <ThemeToggle />

          {!session ? (
            <Link href="/login">
              <Button variant="default" className="font-semibold rounded-full px-2 sm:px-4 md:px-6 h-8 sm:h-10">
                <LogIn className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Sign In</span>
                <span className="hidden min-[400px]:inline sm:hidden ml-2">Login</span>
              </Button>
            </Link>
          ) : role === 'admin' ? (
            <Link href="/admin">
              <Button variant="outline" className="bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500 hover:text-foreground border-indigo-500/20 font-semibold rounded-full px-2 sm:px-4 md:px-6 transition-all h-8 sm:h-10">
                <ShieldAlert className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Super Admin</span>
                <span className="hidden min-[400px]:inline sm:hidden ml-2">Admin</span>
              </Button>
            </Link>
          ) : role === 'student' ? (
            <div className="flex items-center gap-2">
              <Link href="/dashboard">
                <Button variant="outline" className="bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground border-primary/20 font-semibold rounded-full px-2 sm:px-4 md:px-6 transition-all h-8 sm:h-10">
                  <LayoutDashboard className="w-4 h-4 sm:mr-2" />
                  <span className="hidden sm:inline">My Class</span>
                  <span className="hidden min-[400px]:inline sm:hidden ml-2">Class</span>
                </Button>
              </Link>
              <Button onClick={() => signOut({ callbackUrl: '/' })} variant="ghost" className="rounded-full w-8 h-8 sm:w-auto sm:h-10 sm:px-4 flex items-center justify-center text-muted-foreground hover:text-destructive" title="Sign Out">
                <LogOut className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          ) : isStaff ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                title={displayName}
                className="w-9 h-9 rounded-full border border-border bg-card hover:ring-2 hover:ring-primary/50 transition-all flex items-center justify-center overflow-hidden focus:outline-none cursor-pointer"
              >
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xs font-bold text-primary">
                    {displayName.slice(0, 1).toUpperCase()}
                  </span>
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5">
                  <div className="font-semibold text-sm text-foreground truncate">{displayName}</div>
                  <div className="text-[11px] text-muted-foreground capitalize">{role}</div>
                </div>
                <DropdownMenuSeparator />
                {!isDashboard && (
                  <DropdownMenuItem onClick={() => router.push('/dashboard')} className="flex items-center gap-2 cursor-pointer">
                    <LayoutDashboard className="w-4 h-4 text-primary" />
                    <span>Dashboard</span>
                  </DropdownMenuItem>
                )}
                {!disabledFeatures.includes('materials') && (
                  <DropdownMenuItem onClick={() => router.push('/dashboard/materials')} className="flex items-center gap-2 cursor-pointer">
                    <BookOpen className="w-4 h-4 text-sky-400" />
                    <span>Study Materials</span>
                  </DropdownMenuItem>
                )}
                {!disabledFeatures.includes('templates') && (
                  <DropdownMenuItem onClick={() => router.push('/dashboard/templates')} className="flex items-center gap-2 cursor-pointer">
                    <MessageSquareCode className="w-4 h-4 text-emerald-400" />
                    <span>Message Templates</span>
                  </DropdownMenuItem>
                )}
                {!disabledFeatures.includes('users') && (
                  <DropdownMenuItem onClick={() => router.push('/dashboard/users')} className="flex items-center gap-2 cursor-pointer">
                    <Settings className="w-4 h-4 text-amber-400" />
                    <span>Manage Users</span>
                  </DropdownMenuItem>
                )}
                {role === 'school' && (
                  <DropdownMenuItem onClick={() => router.push('/dashboard/settings')} className="flex items-center gap-2 cursor-pointer">
                    <Building2 className="w-4 h-4 text-indigo-400" />
                    <span>School Settings & Billing</span>
                  </DropdownMenuItem>
                )}
                {role === 'school' && (
                  <DropdownMenuItem onClick={() => router.push('/dashboard/audit-logs')} className="flex items-center gap-2 cursor-pointer">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Audit Log</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push('/dashboard/profile')} className="flex items-center gap-2 cursor-pointer">
                  <UserCircle className="w-4 h-4 text-muted-foreground" />
                  <span>My Profile & Photo</span>
                </DropdownMenuItem>
                {isDashboard && (
                  <DropdownMenuItem onClick={openGuidedTour} className="flex items-center gap-2 cursor-pointer text-indigo-400">
                    <Compass className="w-4 h-4" />
                    <span>Guided Tour</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => signOut({ callbackUrl: '/' })}
                  className="flex items-center gap-2 cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </div>
    </nav>
  )
}
