import NextAuth from 'next-auth'
import { authConfig } from './auth.config'

const authMiddleware = NextAuth(authConfig).auth

export default authMiddleware((req) => {
  const { pathname } = req.nextUrl
  const isProtected = pathname.startsWith('/dashboard') || pathname.startsWith('/admin')
  if (isProtected && !req.auth?.user) {
    const signInUrl = new URL('/login', req.url)
    signInUrl.searchParams.set('callbackUrl', pathname)
    return Response.redirect(signInUrl)
  }
  return undefined
})

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}