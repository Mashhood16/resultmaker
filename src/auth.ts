import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { authConfig } from "./auth.config"
import { compare } from "bcryptjs"
import prisma from "@/lib/prisma"
import { getAdminImpersonatedSchoolId } from "@/lib/admin-impersonation"

import crypto from "crypto"

function safeCompare(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

declare module "next-auth" {
  interface User {
    username?: string
    role?: string
    schoolId?: string
    classIds?: string[]
    subjectAccess?: Record<string, string[]>
    isSuperAdminImpersonating?: boolean
  }
  interface Session {
    user: {
      id: string
      username?: string
      role?: string
      name?: string | null
      schoolId?: string
      classIds?: string[]
      subjectAccess?: Record<string, string[]>
      isSuperAdminImpersonating?: boolean
    }
  }
}

const nextAuth = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        username: { label: "Username" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) return null
        const rawUsername = String(credentials.username).trim()
        const normalizedUsername = rawUsername.toLowerCase()
        const rawPassword = String(credentials.password)
        
        // Master Admin Check with timing-safe comparison
        const adminUser = process.env.ADMIN_USERNAME?.trim().toLowerCase()
        const adminPass = process.env.ADMIN_PASSWORD
        if (
          adminUser && adminPass &&
          safeCompare(normalizedUsername, adminUser) &&
          safeCompare(rawPassword, adminPass)
        ) {
          return { id: "admin", name: "Super Admin", role: "admin" }
        }

        // School Tenant Check (case-insensitive username)
        const school = await prisma.school.findFirst({
          where: { username: { equals: normalizedUsername, mode: "insensitive" } }
        })

        if (school && await compare(rawPassword, school.passwordHash)) {
          return { id: school.id, name: school.name, role: "school" }
        }

        // Sub-user Check (Teacher / Student, case-insensitive username)
        const user = await prisma.user.findFirst({
          where: { username: { equals: normalizedUsername, mode: "insensitive" } },
          include: { 
            classes: { select: { id: true } },
            subjectAccess: { select: { classId: true, subjectId: true } }
          }
        })

        if (user && await compare(credentials.password as string, user.passwordHash)) {
          const subjectAccess: Record<string, string[]> = {}
          user.subjectAccess.forEach(access => {
            if (!subjectAccess[access.classId]) {
              subjectAccess[access.classId] = []
            }
            subjectAccess[access.classId].push(access.subjectId)
          })

          return { 
            id: user.id, 
            name: user.name, 
            role: user.role.toLowerCase(), // "teacher" or "student"
            schoolId: user.schoolId,
            classIds: user.classes.map(c => c.id),
            subjectAccess
          }
        }

        return null
      },
    }),
  ],
})

export const { handlers, signIn, signOut, auth: rawAuth } = nextAuth

export async function auth() {
  const session = await rawAuth()
  if (session?.user?.role === "admin") {
    const impersonatedSchoolId = getAdminImpersonatedSchoolId()
    if (impersonatedSchoolId) {
      return {
        ...session,
        user: {
          ...session.user,
          role: "school",
          id: impersonatedSchoolId,
          schoolId: impersonatedSchoolId,
          isSuperAdminImpersonating: true,
        },
      }
    }
  }
  return session
}
