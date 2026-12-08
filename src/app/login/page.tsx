'use client'

import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { authenticate } from "./actions"
import { useState } from "react"

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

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
    <div className="min-h-[calc(100vh-4rem)] bg-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">Welcome back</h1>
          <p className="text-muted-foreground">Sign in to manage your school&apos;s results.</p>
        </div>

        <Card className="border border-border bg-white shadow-sm">
          <CardContent className="p-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-sm font-medium text-foreground">Username</Label>
                <Input
                  id="username"
                  name="username"
                  type="text"
                  required
                  className="h-11 bg-white border-border text-foreground rounded-xl focus-visible:ring-primary/30 focus-visible:border-primary"
                  placeholder="Enter your username"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-foreground">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  required
                  className="h-11 bg-white border-border text-foreground rounded-xl focus-visible:ring-primary/30 focus-visible:border-primary"
                  placeholder="••••••••"
                />
              </div>

              {error && (
                <div className="p-3 bg-destructive/5 border border-destructive/20 rounded-xl text-sm text-destructive text-center">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl transition-colors disabled:opacity-50"
              >
                {isLoading ? 'Signing In...' : 'Sign In'}
              </Button>
            </form>

            <div className="mt-6 pt-5 border-t border-border text-center">
              <a href="/parent" className="text-sm text-primary hover:text-primary/80 transition-colors font-medium">
                Are you a parent? Open Parent Portal →
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
