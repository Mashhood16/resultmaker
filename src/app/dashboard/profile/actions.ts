'use server'

import prisma from '@/lib/prisma'
import { auth } from '@/auth'
import { compare, hash } from 'bcryptjs'
import { revalidatePath } from 'next/cache'

export async function updateProfileAction(data: {
  name: string
  senderName?: string
  username: string
  currentPassword?: string
  newPassword?: string
}) {
  const session = await auth()
  if (!session?.user) {
    return { success: false, error: 'Unauthorized: Please sign in again.' }
  }

  const role = session.user.role
  const cleanName = (data.name || '').trim()
  const cleanSenderName = (data.senderName || '').trim()
  const cleanUsername = (data.username || '').trim().toLowerCase()
  const currentPassword = data.currentPassword || ''
  const newPassword = data.newPassword || ''

  if (role !== 'teacher' && role !== 'school') {
    return { success: false, error: 'Profile editing is available for teachers and school admins.' }
  }

  if (cleanName.length < 1 || cleanName.length > 100) {
    return { success: false, error: 'Name must be between 1 and 100 characters.' }
  }

  if (cleanSenderName.length > 100) {
    return { success: false, error: 'Personal sign-off name must not exceed 100 characters.' }
  }

  if (!/^[a-zA-Z0-9_.-]{3,50}$/.test(cleanUsername)) {
    return {
      success: false,
      error: 'Username must be 3-50 characters (letters, numbers, underscores, dots, hyphens).',
    }
  }

  if (newPassword && (newPassword.length < 6 || newPassword.length > 100)) {
    return { success: false, error: 'New password must be between 6 and 100 characters.' }
  }

  try {
    if (role === 'teacher') {
      const user = await prisma.user.findUnique({ where: { id: session.user.id } })
      if (!user) return { success: false, error: 'Account not found.' }

      if (cleanUsername !== user.username) {
        const [dupUser, dupSchool] = await Promise.all([
          prisma.user.findUnique({ where: { username: cleanUsername } }),
          prisma.school.findUnique({ where: { username: cleanUsername } }),
        ])
        if (dupUser || dupSchool) {
          return { success: false, error: 'That username is already taken.' }
        }
      }

      let passwordHashUpdate: string | undefined
      if (newPassword) {
        if (!currentPassword) {
          return { success: false, error: 'Please enter your current password to set a new one.' }
        }
        const valid = await compare(currentPassword, user.passwordHash)
        if (!valid) {
          return { success: false, error: 'Current password is incorrect.' }
        }
        passwordHashUpdate = await hash(newPassword, 12)
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          name: cleanName,
          username: cleanUsername,
          ...(passwordHashUpdate ? { passwordHash: passwordHashUpdate } : {}),
        },
      })
    } else {
      const school = await prisma.school.findUnique({ where: { id: session.user.id } })
      if (!school) return { success: false, error: 'School account not found.' }

      if (cleanUsername !== school.username) {
        const [dupUser, dupSchool] = await Promise.all([
          prisma.user.findUnique({ where: { username: cleanUsername } }),
          prisma.school.findUnique({ where: { username: cleanUsername } }),
        ])
        if (dupUser || dupSchool) {
          return { success: false, error: 'That username is already taken.' }
        }
      }

      let passwordHashUpdate: string | undefined
      if (newPassword) {
        if (!currentPassword) {
          return { success: false, error: 'Please enter your current password to set a new one.' }
        }
        const valid = await compare(currentPassword, school.passwordHash)
        if (!valid) {
          return { success: false, error: 'Current password is incorrect.' }
        }
        passwordHashUpdate = await hash(newPassword, 12)
      }

      await prisma.school.update({
        where: { id: school.id },
        data: {
          name: cleanName,
          senderName: cleanSenderName || null,
          username: cleanUsername,
          ...(passwordHashUpdate ? { passwordHash: passwordHashUpdate } : {}),
        },
      })
    }

    revalidatePath('/dashboard')
    revalidatePath('/dashboard/profile')
    revalidatePath('/dashboard/uploads')
    revalidatePath('/dashboard/templates')
    return { success: true, message: 'Profile updated successfully.' }
  } catch (error: any) {
    console.error('Update profile error:', error)
    return { success: false, error: error.message || 'Failed to update profile.' }
  }
}
