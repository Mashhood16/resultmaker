'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { UserCircle, Save, Loader2, KeyRound, ShieldCheck, UploadCloud } from 'lucide-react'
import { toast } from 'sonner'
import { updateProfileAction } from './actions'

interface ProfileFormProps {
  role: 'teacher' | 'school'
  initialName: string
  initialSenderName?: string
  initialAvatarUrl?: string
  initialUsername: string
  schoolName?: string
  assignedClasses?: string[]
}

export function ProfileForm({
  role,
  initialName,
  initialSenderName = '',
  initialAvatarUrl = '',
  initialUsername,
  schoolName,
  assignedClasses = [],
}: ProfileFormProps) {
  const router = useRouter()
  const [name, setName] = useState(initialName)
  const [senderName, setSenderName] = useState(initialSenderName)
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [username, setUsername] = useState(initialUsername)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (newPassword && newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.')
      return
    }

    setIsSaving(true)
    try {
      const res = await updateProfileAction({
        name,
        senderName: role === 'school' ? senderName : undefined,
        username,
        currentPassword: newPassword ? currentPassword : '',
        newPassword,
      })

      if (res.success) {
        toast.success(res.message)
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
      } else {
        toast.error(res.error)
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save profile.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <Card className="bg-card border-border shadow-xl rounded-3xl overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500" />
        <CardHeader className="pt-8 px-8 pb-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 text-primary flex items-center justify-center overflow-hidden shrink-0">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarUrl} alt={name} className="w-full h-full object-cover" />
                ) : (
                  <UserCircle className="w-7 h-7" />
                )}
              </div>
              <div>
                <CardTitle className="text-2xl font-black tracking-tight text-foreground">
                  My Profile
                </CardTitle>
                <CardDescription className="text-muted-foreground mt-0.5">
                  {role === 'school'
                    ? 'Manage your school name, personal WhatsApp sign-off name, username, and password.'
                    : 'Manage your profile photo, display name (used in WhatsApp message footers), username, and password.'}
                </CardDescription>
              </div>
            </div>
            <Badge variant="outline" className="text-xs px-3 py-1 bg-primary/10 text-primary border-primary/25 font-semibold capitalize">
              <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />
              {role === 'school' ? 'School Admin' : 'Teacher'}
            </Badge>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-muted/60 hover:bg-muted border border-border text-xs font-semibold text-foreground transition-colors">
              {isUploadingAvatar ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
              ) : (
                <UploadCloud className="w-3.5 h-3.5 text-primary" />
              )}
              {isUploadingAvatar ? 'Uploading...' : avatarUrl ? 'Change Profile Picture' : 'Upload Profile Picture'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                disabled={isUploadingAvatar}
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  setIsUploadingAvatar(true)
                  try {
                    const fd = new FormData()
                    fd.append('file', file)
                    const res = await fetch('/api/upload/avatar', { method: 'POST', body: fd })
                    const data = await res.json()
                    if (!res.ok || !data.url) {
                      toast.error(data.error || 'Failed to upload profile picture.')
                      return
                    }
                    setAvatarUrl(data.url)
                    toast.success('Profile picture updated!')
                    router.refresh()
                  } catch {
                    toast.error('Network error uploading picture.')
                  } finally {
                    setIsUploadingAvatar(false)
                    e.target.value = ''
                  }
                }}
              />
            </label>
            <span className="text-xs text-muted-foreground">Shown in the top bar profile menu (max 2MB)</span>
          </div>
        </CardHeader>

        <CardContent className="px-8 pb-8 pt-2">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Account Details */}
            <div className="space-y-4">
              {role === 'school' ? (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="profileSenderName" className="text-xs font-bold uppercase tracking-wider text-foreground">
                      My Personal / Teacher Name (WhatsApp Sign-off)
                    </Label>
                    <Input
                      id="profileSenderName"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="e.g. Muhammad Mashhood Tariq"
                      className="h-11 bg-background"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Used when you select <strong>My Name</strong> on the upload/notice forms while teaching a class.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profileName" className="text-xs font-bold uppercase tracking-wider text-foreground">
                      School Name
                    </Label>
                    <Input
                      id="profileName"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="e.g. The Knowledge Academy"
                      className="h-11 bg-background"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Shown on leaderboards and used when you select <strong>School Name</strong> for WhatsApp sign-offs.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="profileName" className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Your Name (WhatsApp Sign-off)
                    </Label>
                    <Input
                      id="profileName"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="e.g. Sir Usman Ali"
                      className="h-11 bg-background"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      This name is automatically added at the bottom of WhatsApp messages you send to parents.
                    </p>
                  </div>

                  {schoolName && (
                    <div className="p-3 rounded-xl border border-border bg-muted/30 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">School:</span>
                      <span className="font-semibold text-foreground">{schoolName}</span>
                    </div>
                  )}

                  {assignedClasses.length > 0 && (
                    <div className="p-3 rounded-xl border border-border bg-muted/30 flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="text-muted-foreground mr-1">Assigned Classes:</span>
                      {assignedClasses.map((cls) => (
                        <Badge key={cls} variant="secondary" className="text-[11px]">
                          {cls}
                        </Badge>
                      ))}
                    </div>
                  )}
                </>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="profileUsername" className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Login Username
                </Label>
                <Input
                  id="profileUsername"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="h-11 bg-background font-mono text-sm"
                />
              </div>
            </div>

            {/* Change Password */}
            <div className="pt-4 border-t border-border space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                <KeyRound className="w-4 h-4 text-primary" />
                Change Password <span className="text-xs font-normal text-muted-foreground">(leave blank to keep current)</span>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="currentPassword" className="text-xs text-muted-foreground">
                  Current Password
                </Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Required only if changing password"
                  className="h-10 bg-background"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="newPassword" className="text-xs text-muted-foreground">
                    New Password
                  </Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    className="h-10 bg-background"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword" className="text-xs text-muted-foreground">
                    Confirm New Password
                  </Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="h-10 bg-background"
                  />
                </div>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSaving}
              className="w-full h-12 rounded-xl font-bold text-base shadow-lg shadow-primary/20"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving Changes...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Profile
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
