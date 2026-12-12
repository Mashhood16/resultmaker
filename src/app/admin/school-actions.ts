'use server'

import prisma from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { hash } from 'bcryptjs'
import { rawAuth } from '@/auth'
import { setAdminImpersonatedSchoolId } from '@/lib/admin-impersonation'
import { logAudit } from '@/lib/audit'

async function requireSuperAdmin() {
  const session = await rawAuth()
  if (!session?.user || session.user.role !== 'admin') {
    throw new Error('Forbidden: Super Admin access required.')
  }
  return session
}

export async function addSchool(formData: FormData) {
  try {
    await requireSuperAdmin()
  } catch {
    return { error: 'Forbidden: Super Admin access required.' }
  }

  const rawName = formData.get('name')
  const rawUsername = formData.get('username')
  const rawPassword = formData.get('password')
  const rawSenderName = formData.get('senderName')
  const rawPrimaryColor = formData.get('primaryColor')
  const rawSecondaryColor = formData.get('secondaryColor')
  const rawPlanTier = formData.get('planTier')
  const rawSubStatus = formData.get('subscriptionStatus')
  const rawInstitutionType = formData.get('institutionType')

  if (typeof rawName !== 'string' || typeof rawUsername !== 'string' || typeof rawPassword !== 'string') {
    return { error: 'Name, username, and password are required.' }
  }

  const cleanName = rawName.trim()
  const cleanUsername = rawUsername.trim().toLowerCase()
  const password = rawPassword
  const senderName = typeof rawSenderName === 'string' && rawSenderName.trim() ? rawSenderName.trim() : null
  const primaryColor = typeof rawPrimaryColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(rawPrimaryColor.trim()) ? rawPrimaryColor.trim() : '#4f46e5'
  const secondaryColor = typeof rawSecondaryColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(rawSecondaryColor.trim()) ? rawSecondaryColor.trim() : '#0ea5e9'
  const planTier = rawPlanTier === 'starter' || rawPlanTier === 'pro' ? rawPlanTier : 'free'
  const subscriptionStatus = rawSubStatus === 'active' ? 'active' : 'trialing'
  const institutionType = rawInstitutionType === 'college' || rawInstitutionType === 'academy' ? rawInstitutionType : 'school'

  if (cleanName.length < 2 || cleanName.length > 100) {
    return { error: 'School name must be between 2 and 100 characters.' }
  }

  if (!/^[a-zA-Z0-9_-]{3,50}$/.test(cleanUsername)) {
    return { error: 'Username must be 3-50 characters (letters, numbers, underscores, hyphens).' }
  }

  if (password.length < 6 || password.length > 100) {
    return { error: 'Password must be between 6 and 100 characters.' }
  }

  try {
    const [existingSchool, existingUser] = await Promise.all([
      prisma.school.findFirst({ where: { username: { equals: cleanUsername, mode: 'insensitive' } }, select: { id: true } }),
      prisma.user.findFirst({ where: { username: { equals: cleanUsername, mode: 'insensitive' } }, select: { id: true } }),
    ])

    if (existingSchool || existingUser) {
      return { error: 'Username is already in use by another school or user.' }
    }

    const passwordHash = await hash(password, 10)
    const currentPeriodEnd =
      subscriptionStatus === 'active'
        ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        : null

    const created = await prisma.school.create({
      data: {
        name: cleanName,
        username: cleanUsername,
        passwordHash,
        senderName,
        primaryColor,
        secondaryColor,
        planTier,
        subscriptionStatus,
        currentPeriodEnd,
        institutionType,
      }
    })

    await logAudit({
      schoolId: created.id,
      actorId: (await rawAuth())?.user?.id,
      actorName: (await rawAuth())?.user?.name || 'Super Admin',
      actorRole: 'admin',
      action: 'SCHOOL_CREATE',
      entityType: 'School',
      entityId: created.id,
      summary: `Created school "${cleanName}" (${cleanUsername})`,
    })

    revalidatePath('/admin')
    return { success: true }
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return { error: 'Username already exists.' }
    }
    return { error: 'Failed to create school.' }
  }
}

export async function getSchools() {
  await requireSuperAdmin()

  const schools = await prisma.school.findMany({
    select: {
      id: true,
      name: true,
      username: true,
      senderName: true,
      institutionType: true,
      primaryColor: true,
      secondaryColor: true,
      planTier: true,
      subscriptionStatus: true,
      billingProvider: true,
      disabledFeatures: true,
      currentPeriodEnd: true,
      createdAt: true,
      _count: {
        select: {
          classes: true,
          users: true,
        },
      },
      classes: {
        select: {
          _count: { select: { students: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return schools.map((s) => ({
    id: s.id,
    name: s.name,
    username: s.username,
    senderName: s.senderName,
    institutionType: s.institutionType || 'school',
    primaryColor: s.primaryColor || '#4f46e5',
    secondaryColor: s.secondaryColor || '#0ea5e9',
    planTier: s.planTier || 'free',
    subscriptionStatus: s.subscriptionStatus || 'trialing',
    billingProvider: s.billingProvider,
    disabledFeatures: s.disabledFeatures || null,
    currentPeriodEnd: s.currentPeriodEnd ? s.currentPeriodEnd.toISOString() : null,
    createdAt: s.createdAt.toISOString(),
    classCount: s._count.classes,
    userCount: s._count.users,
    studentCount: s.classes.reduce((sum, c) => sum + c._count.students, 0),
  }))
}

export async function getAdminPlatformStats() {
  await requireSuperAdmin()

  const [
    totalSchools,
    activeSchools,
    totalStudents,
    totalTeachers,
    totalScores,
    pendingWhatsapp,
    failedWhatsapp,
    pendingPayments,
  ] = await Promise.all([
    prisma.school.count(),
    prisma.school.count({ where: { subscriptionStatus: 'active' } }),
    prisma.student.count(),
    prisma.user.count({ where: { role: 'TEACHER' } }),
    prisma.score.count(),
    prisma.whatsAppQueue.count({ where: { status: 'PENDING' } }),
    prisma.whatsAppQueue.count({ where: { status: 'FAILED' } }),
    prisma.billingPayment.count({ where: { status: 'PENDING' } }),
  ])

  return {
    totalSchools,
    activeSchools,
    totalStudents,
    totalTeachers,
    totalScores,
    pendingWhatsapp,
    failedWhatsapp,
    pendingPayments,
  }
}

export async function updateSchoolAdminAction(formData: FormData) {
  try {
    await requireSuperAdmin()
  } catch {
    return { error: 'Forbidden' }
  }

  const schoolId = String(formData.get('schoolId') || '')
  const name = String(formData.get('name') || '').trim()
  const username = String(formData.get('username') || '').trim().toLowerCase()
  const senderName = String(formData.get('senderName') || '').trim() || null
  const rawPrimary = String(formData.get('primaryColor') || '').trim()
  const rawSecondary = String(formData.get('secondaryColor') || '').trim()
  const primaryColor = /^#[0-9A-Fa-f]{6}$/.test(rawPrimary) ? rawPrimary : undefined
  const secondaryColor = /^#[0-9A-Fa-f]{6}$/.test(rawSecondary) ? rawSecondary : undefined
  const planTier = String(formData.get('planTier') || 'free')
  const subscriptionStatus = String(formData.get('subscriptionStatus') || 'trialing')
  const extendDays = Number(formData.get('extendDays') || 0)
  const institutionTypeRaw = String(formData.get('institutionType') || 'school')
  const institutionType = institutionTypeRaw === 'college' || institutionTypeRaw === 'academy' ? institutionTypeRaw : 'school'

  if (!schoolId || !name || !username) {
    return { error: 'School ID, name, and username are required.' }
  }
  if (!/^[a-zA-Z0-9_-]{3,50}$/.test(username)) {
    return { error: 'Invalid username format.' }
  }

  const [conflictSchool, conflictUser] = await Promise.all([
    prisma.school.findFirst({
      where: { username: { equals: username, mode: 'insensitive' }, NOT: { id: schoolId } },
      select: { id: true },
    }),
    prisma.user.findFirst({
      where: { username: { equals: username, mode: 'insensitive' } },
      select: { id: true },
    }),
  ])
  if (conflictSchool || conflictUser) {
    return { error: 'Username is already taken.' }
  }

  const existing = await prisma.school.findUnique({
    where: { id: schoolId },
    select: { currentPeriodEnd: true },
  })
  if (!existing) return { error: 'School not found.' }

  let nextPeriodEnd = existing.currentPeriodEnd
  if (extendDays > 0) {
    const base =
      existing.currentPeriodEnd && existing.currentPeriodEnd.getTime() > Date.now()
        ? existing.currentPeriodEnd.getTime()
        : Date.now()
    nextPeriodEnd = new Date(base + extendDays * 24 * 60 * 60 * 1000)
  }

  await prisma.school.update({
    where: { id: schoolId },
    data: {
      name,
      username,
      senderName,
      ...(primaryColor ? { primaryColor } : {}),
      ...(secondaryColor ? { secondaryColor } : {}),
      planTier,
      subscriptionStatus,
      institutionType,
      ...(nextPeriodEnd ? { currentPeriodEnd: nextPeriodEnd } : {}),
    },
  })

  revalidatePath('/admin')
  return { success: true }
}

export async function resetSchoolPasswordAction(formData: FormData) {
  try {
    await requireSuperAdmin()
  } catch {
    return { error: 'Forbidden' }
  }

  const schoolId = String(formData.get('schoolId') || '')
  const newPassword = String(formData.get('newPassword') || '')

  if (!schoolId || newPassword.length < 6) {
    return { error: 'New password must be at least 6 characters.' }
  }

  const passwordHash = await hash(newPassword, 10)
  await prisma.school.update({
    where: { id: schoolId },
    data: { passwordHash },
  })

  const session = await rawAuth()
  await logAudit({
    schoolId,
    actorId: session?.user?.id,
    actorName: session?.user?.name || 'Super Admin',
    actorRole: 'admin',
    action: 'SCHOOL_PASSWORD_RESET',
    entityType: 'School',
    entityId: schoolId,
    summary: `Reset password for school ${schoolId}`,
  })

  revalidatePath('/admin')
  return { success: true }
}

export async function deleteSchoolAction(formData: FormData) {
  try {
    await requireSuperAdmin()
  } catch {
    return { error: 'Forbidden' }
  }

  const schoolId = String(formData.get('schoolId') || '')
  if (!schoolId) return { error: 'Missing schoolId' }

  const school = await prisma.school.findUnique({ where: { id: schoolId }, select: { name: true } })
  if (!school) return { error: 'School not found.' }

  await logAudit({
    schoolId,
    actorId: (await rawAuth())?.user?.id,
    actorName: (await rawAuth())?.user?.name || 'Super Admin',
    actorRole: 'admin',
    action: 'SCHOOL_DELETE',
    entityType: 'School',
    entityId: schoolId,
    summary: `Deleted school "${school.name}"`,
  })

  // Delete students/scores attached to classes before deleting school (Student->Class has no cascade)
  const classes = await prisma.class.findMany({
    where: { schoolId },
    select: { id: true },
  })
  const classIds = classes.map((c) => c.id)
  if (classIds.length > 0) {
    await prisma.student.deleteMany({ where: { classId: { in: classIds } } })
  }

  await prisma.school.delete({ where: { id: schoolId } })
  revalidatePath('/admin')
  return { success: true }
}

export async function impersonateSchoolAction(formData: FormData) {
  const session = await requireSuperAdmin()
  const schoolId = String(formData.get('schoolId') || '')
  const school = await prisma.school.findUnique({ where: { id: schoolId }, select: { id: true, name: true } })
  if (!school) {
    throw new Error('School not found')
  }
  await logAudit({
    schoolId: school.id,
    actorId: session.user.id,
    actorName: session.user.name || 'Super Admin',
    actorRole: 'admin',
    action: 'ADMIN_IMPERSONATE',
    entityType: 'School',
    entityId: school.id,
    summary: `Super admin impersonated school "${school.name}"`,
  })
  setAdminImpersonatedSchoolId(school.id)
  redirect('/dashboard')
}

export async function getBillingPayments() {
  await requireSuperAdmin()

  return prisma.billingPayment.findMany({
    include: {
      school: {
        select: { id: true, name: true, username: true, planTier: true, subscriptionStatus: true }
      }
    },
    orderBy: { createdAt: 'desc' },
    take: 100
  })
}

export async function reviewBillingPaymentAction(formData: FormData) {
  try {
    await requireSuperAdmin()
  } catch {
    return { error: 'Forbidden: Admin access required.' }
  }

  const paymentId = String(formData.get('paymentId') || '')
  const decision = String(formData.get('decision') || '') === 'APPROVED' ? 'APPROVED' : 'REJECTED'

  const payment = await prisma.billingPayment.findUnique({ where: { id: paymentId } })
  if (!payment) {
    return { error: 'Payment not found.' }
  }

  if (decision === 'APPROVED') {
    const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    await prisma.$transaction([
      prisma.billingPayment.update({
        where: { id: payment.id },
        data: { status: 'APPROVED' }
      }),
      prisma.school.update({
        where: { id: payment.schoolId },
        data: {
          planTier: payment.planTier,
          subscriptionStatus: 'active',
          billingProvider: payment.method,
          paymentReference: payment.reference,
          currentPeriodEnd: nextMonth
        }
      })
    ])
  } else {
    await prisma.billingPayment.update({
      where: { id: payment.id },
      data: { status: 'REJECTED' }
    })
  }

  const session = await rawAuth()
  await logAudit({
    schoolId: payment.schoolId,
    actorId: session?.user?.id,
    actorName: session?.user?.name || 'Super Admin',
    actorRole: 'admin',
    action: 'BILLING_REVIEW',
    entityType: 'BillingPayment',
    entityId: payment.id,
    summary: `Billing payment ${payment.id} ${decision}`,
  })

  revalidatePath('/admin')
  revalidatePath('/dashboard/settings')
  return { success: true }
}

export async function toggleSchoolFeatureAction(formData: FormData) {
  try {
    await requireSuperAdmin()
  } catch {
    return { error: 'Forbidden' }
  }

  const schoolId = String(formData.get('schoolId') || '')
  const feature = String(formData.get('feature') || '')
  const enabled = String(formData.get('enabled') || '') === 'true'
  if (!schoolId || !feature) return { error: 'Missing params' }

  const school = await prisma.school.findUnique({ where: { id: schoolId }, select: { disabledFeatures: true } })
  if (!school) return { error: 'School not found' }

  let disabled: string[] = []
  try { disabled = school.disabledFeatures ? JSON.parse(school.disabledFeatures) : [] } catch { disabled = [] }
  if (enabled) {
    disabled = disabled.filter((f) => f !== feature)
  } else {
    if (!disabled.includes(feature)) disabled.push(feature)
  }
  await prisma.school.update({ where: { id: schoolId }, data: { disabledFeatures: JSON.stringify(disabled) } })
  revalidatePath('/admin')
  return { success: true }
}

export async function lockSchoolAction(formData: FormData) {
  try {
    await requireSuperAdmin()
  } catch {
    return { error: 'Forbidden' }
  }

  const schoolId = String(formData.get('schoolId') || '')
  const lock = String(formData.get('lock') || '') === 'true'
  if (!schoolId) return { error: 'Missing schoolId' }

  await prisma.school.update({
    where: { id: schoolId },
    data: { subscriptionStatus: lock ? 'suspended' : 'active' },
  })
  revalidatePath('/admin')
  return { success: true }
}
