'use client'

import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { authenticate } from "./actions"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Eye, EyeOff } from "lucide-react"

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const router = useRouter()

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsLoading(true)
    const formData = new FormData(event.currentTarget)
    try {
      const res = await authenticate(formData)
      if (typeof res === 'string') {
        setError(res)
      } else if (res && typeof res === 'object' && 'redirectUrl' in res) {
        window.location.href = res.redirectUrl
      }
    } catch (err) {
      console.error(err)
      setError('An unexpected error occurred.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] w-full bg-background text-foreground relative overflow-hidden">
      {/* Dynamic Background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-primary/20 via-background to-background z-0" />
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-primary/10 blur-[120px] rounded-full z-0 pointer-events-none" />

      <div className="w-full flex items-center justify-center z-10 px-4">
        <Card className="w-full max-w-md border-border bg-card shadow-xl overflow-hidden rounded-3xl">
          <div className="h-2 w-full bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400" />
          <CardHeader className="space-y-3 pb-8 pt-8 px-8">
            <CardTitle className="text-3xl font-black tracking-tight text-center text-foreground">
              Welcome Back
            </CardTitle>
            <CardDescription className="text-muted-foreground text-center text-base">
              Sign in to manage your school&apos;s results.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-10">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Username</Label>
                <Input 
                  id="username" 
                  name="username" 
                  type="text" 
                  required 
                  className="bg-transparent border-border text-foreground h-12 focus-visible:ring-primary/50 focus-visible:border-primary transition-all rounded-xl" 
                  placeholder="Enter your username"
                />
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Password</Label>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    className="bg-transparent border-border text-foreground h-12 focus-visible:ring-primary/50 focus-visible:border-primary transition-all rounded-xl pr-12"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              
              {error && (
                <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-xl text-sm text-destructive text-center animate-in fade-in zoom-in duration-300">
                  {error}
                </div>
              )}
              
              <Button 
                type="submit" 
                disabled={isLoading}
                className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl transition-all shadow-lg hover:shadow-primary/25 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Signing In...' : 'Sign In'}
              </Button>
            </form>
            <div className="mt-5 pt-4 border-t border-border text-center space-y-2">
              <a
                href="/parent"
                className="text-xs font-medium text-primary hover:text-primary/80 transition-colors block"
              >
                Are you a parent? Open Parent Portal →
              </a>
              <p className="text-xs text-muted-foreground">
                Need an account? Contact your school administrator.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
