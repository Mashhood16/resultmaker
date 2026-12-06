'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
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
  LayoutGrid,
} from 'lucide-react'
import { Session } from 'next-auth'
import { signOut } from 'next-auth/react'
import { ThemeToggle } from '@/components/theme-toggle'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export function Navbar({ session }: { session: Session | null }) {
  const pathname = usePathname()
  const role = session?.user?.role
  const isStaff = role === 'school' || role === 'teacher'
  const isDashboard = pathname?.startsWith('/dashboard')

  function openGuidedTour() {
    window.dispatchEvent(new CustomEvent('open-guided-tour'))
  }

  return (
    <nav className="border-b border-border bg-background/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
        <Link href="/" className="flex items-center gap-1 group shrink-0">
          <img src="/logo.png" alt="CendroClass Logo" className="h-10 sm:h-12 w-auto object-contain" />
          <span className="font-bold text-lg md:text-xl tracking-tight text-foreground group-hover:text-primary transition-colors">
            CendroClass
          </span>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {isStaff && (
            <div className="flex items-center gap-1">
              {/* Quick Top-Bar Icons */}
              <Link href="/dashboard/materials" title="Study Materials">
                <Button variant="ghost" size="icon" className="hidden sm:inline-flex h-9 w-9 text-muted-foreground hover:text-foreground">
                  <BookOpen className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/dashboard/templates" title="Message Templates">
                <Button variant="ghost" size="icon" className="hidden sm:inline-flex h-9 w-9 text-muted-foreground hover:text-foreground">
                  <MessageSquareCode className="w-4 h-4" />
                </Button>
              </Link>
              {role === 'school' && (
                <Link href="/dashboard/settings" title="School Settings">
                  <Button variant="ghost" size="icon" className="hidden sm:inline-flex h-9 w-9 text-muted-foreground hover:text-foreground">
                    <Building2 className="w-4 h-4" />
                  </Button>
                </Link>
              )}
              {isDashboard && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={openGuidedTour}
                  title="Start Guided Tour"
                  className="h-9 w-9 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10"
                >
                  <Compass className="w-4 h-4" />
                </Button>
              )}

              {/* Dropdown Menu for Secondary & Admin Tools */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-9 px-2.5 sm:px-3 gap-1.5 border-border bg-card/70 text-foreground">
                    <LayoutGrid className="w-4 h-4 text-primary" />
                    <span className="hidden md:inline text-xs font-semibold">Tools</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel className="text-xs text-muted-foreground">
                    School & Account Tools
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/materials" className="flex items-center gap-2 cursor-pointer">
                      <BookOpen className="w-4 h-4 text-sky-400" />
                      <span>Study Materials</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/templates" className="flex items-center gap-2 cursor-pointer">
                      <MessageSquareCode className="w-4 h-4 text-emerald-400" />
                      <span>Message Templates</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/users" className="flex items-center gap-2 cursor-pointer">
                      <Settings className="w-4 h-4 text-amber-400" />
                      <span>Manage Users</span>
                    </Link>
                  </DropdownMenuItem>
                  {role === 'school' && (
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/settings" className="flex items-center gap-2 cursor-pointer">
                        <Building2 className="w-4 h-4 text-indigo-400" />
                        <span>School Settings & Billing</span>
                      </Link>
                    </DropdownMenuItem>
                  )}
                  {role === 'school' && (
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/audit-logs" className="flex items-center gap-2 cursor-pointer">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>Audit Log</span>
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/profile" className="flex items-center gap-2 cursor-pointer">
                      <UserCircle className="w-4 h-4 text-muted-foreground" />
                      <span>My Profile</span>
                    </Link>
                  </DropdownMenuItem>
                  {isDashboard && (
                    <DropdownMenuItem onClick={openGuidedTour} className="flex items-center gap-2 cursor-pointer text-indigo-400">
                      <Compass className="w-4 h-4" />
                      <span>Guided Tour</span>
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}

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
          ) : (
            <div className="flex items-center gap-1.5">
              {!isDashboard && (
                <Link href="/dashboard">
                  <Button variant="outline" className="bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground border-primary/20 font-semibold rounded-full px-2 sm:px-4 transition-all h-8 sm:h-10">
                    <LayoutDashboard className="w-4 h-4 sm:mr-2" />
                    <span className="hidden sm:inline">Dashboard</span>
                  </Button>
                </Link>
              )}
              <Button onClick={() => signOut({ callbackUrl: '/' })} variant="ghost" className="rounded-full w-8 h-8 sm:w-auto sm:h-10 sm:px-3 flex items-center justify-center text-muted-foreground hover:text-destructive" title="Sign Out">
                <LogOut className="w-4 h-4 sm:mr-1.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}
