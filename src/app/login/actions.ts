'use server'

import { signIn, rawAuth } from "@/auth"
import { AuthError } from "next-auth"
import { cookies, headers } from "next/headers"
import crypto from "crypto"
import { loginRateLimiter } from "@/lib/rate-limit"

export async function authenticate(formData: FormData) {
  const username = String(formData.get('username') || '').trim().toLowerCase()
  const password = String(formData.get('password') || '')

  if (!username || !password) {
    return 'Username and password are required.'
  }

  const cookieStore = cookies()
  let deviceToken = cookieStore.get('cendro_login_token')?.value
  if (!deviceToken) {
    deviceToken = crypto.randomUUID()
    cookieStore.set('cendro_login_token', deviceToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30
    })
  }

  // Throttle by client IP + username so attackers cannot bypass by dropping/rotating the device cookie.
  const hdrs = headers()
  const forwarded = hdrs.get('x-forwarded-for')
  const ip = (forwarded ? forwarded.split(',')[0].trim() : null) || hdrs.get('x-real-ip') || 'unknown'
  const throttleKey = `${ip}_${username}`
  const rateLimitStatus = await loginRateLimiter.check(throttleKey)
  if (!rateLimitStatus.allowed) {
    return `Too many failed login attempts. Please wait ${rateLimitStatus.remainingMinutes || 15} minute(s) before trying again.`
  }

  try {
    const credentials = Object.fromEntries(formData)
    await signIn('credentials', {
      ...credentials,
      redirect: false
    })
    
    // Clear failed attempts upon successful login
    await loginRateLimiter.clear(throttleKey)

    const adminUser = process.env.ADMIN_USERNAME?.trim().toLowerCase()
    const session = await rawAuth()
    if (session?.user?.role === 'admin' || (adminUser && username === adminUser)) {
      return { redirectUrl: '/admin' }
    } else {
      return { redirectUrl: '/dashboard' }
    }
  } catch (error) {
    await loginRateLimiter.recordFailure(throttleKey)
    if (error instanceof AuthError) {
      switch (error.type) {
        case 'CredentialsSignin':
          return 'Invalid username or password.'
        default:
          return `Auth Error: ${error.message}`
      }
    }
    console.error('Login action error:', error)
    return 'An unexpected error occurred during login. Please check Vercel logs.'
  }
}
