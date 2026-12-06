import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import { ProfileForm } from './profile-form'

export const dynamic = 'force-dynamic'

export default async function ProfilePage() {
  const session = await auth()
  if (!session?.user) {
    redirect('/login')
  }

  const role = session.user.role
  if (role === 'student') {
    redirect('/dashboard')
  }

  if (role === 'admin') {
    return (
      <div className="p-4 md:p-8 max-w-2xl mx-auto">
        <div className="rounded-2xl border border-border bg-card p-6 text-center space-y-2">
          <h1 className="text-xl font-bold text-foreground">Master Admin Account</h1>
          <p className="text-sm text-muted-foreground">
            Master admin credentials are managed via environment variables (<code className="px-1 py-0.5 rounded bg-muted">ADMIN_USERNAME</code> / <code className="px-1 py-0.5 rounded bg-muted">ADMIN_PASSWORD</code>).
          </p>
        </div>
      </div>
    )
  }

  if (role === 'teacher') {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        school: { select: { name: true } },
        classes: { select: { name: true }, orderBy: { name: 'asc' } },
      },
    })

    if (!user) redirect('/login')

    return (
      <div className="p-4 md:p-8 w-full">
        <ProfileForm
          role="teacher"
          initialName={user.name}
          initialAvatarUrl={user.avatarUrl || ''}
          initialUsername={user.username}
          schoolName={user.school?.name}
          assignedClasses={user.classes.map((c) => c.name)}
        />
      </div>
    )
  }

  // School admin
  const school = await prisma.school.findUnique({
    where: { id: session.user.id },
    select: { name: true, senderName: true, username: true, logoUrl: true },
  })

  if (!school) redirect('/login')

  return (
    <div className="p-4 md:p-8 w-full">
      <ProfileForm
        role="school"
        initialName={school.name}
        initialSenderName={school.senderName || ''}
        initialAvatarUrl={school.logoUrl || ''}
        initialUsername={school.username}
      />
    </div>
  )
}
