import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import { getSchoolMessageTemplates } from '@/lib/message-templates'
import { MessageTemplatesView } from '../message-templates-view'

export const dynamic = 'force-dynamic'

export default async function TemplatesPage() {
  const session = await auth()
  if (!session?.user) {
    redirect('/login')
  }
  const role = session.user.role
  if (role !== 'school' && role !== 'teacher' && role !== 'admin') {
    redirect('/')
  }

  const schoolId = role === 'school' ? session.user.id : session.user.schoolId
  if (!schoolId) {
    redirect('/dashboard')
  }

  const schoolRecord = await prisma.school.findUnique({
    where: { id: schoolId },
    select: { name: true, senderName: true }
  })

  const initialTemplates = await getSchoolMessageTemplates(schoolId)

  return (
    <div className="p-4 md:p-8 w-full max-w-6xl mx-auto">
      <MessageTemplatesView 
        initialTemplates={initialTemplates} 
        schoolName={schoolRecord?.senderName?.trim() || schoolRecord?.name || session.user.name || 'Our School'} 
      />
    </div>
  )
}
