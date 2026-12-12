'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Building2, Plus, Loader2, ExternalLink, KeyRound, Pencil, Trash2, Search, Shield, Lock, Unlock } from 'lucide-react'
import { toast } from 'sonner'
import {
  addSchool,
  deleteSchoolAction,
  impersonateSchoolAction,
  resetSchoolPasswordAction,
  updateSchoolAdminAction,
  toggleSchoolFeatureAction,
  lockSchoolAction,
} from './school-actions'

export type AdminSchoolRow = {
  id: string
  name: string
  username: string
  senderName: string | null
  institutionType: string
  primaryColor: string
  secondaryColor: string
  planTier: string
  subscriptionStatus: string
  billingProvider: string | null
  disabledFeatures: string | null
  currentPeriodEnd: string | null
  createdAt: string
  classCount: number
  userCount: number
  studentCount: number
}

export function SchoolManagementView({ initialSchools }: { initialSchools: AdminSchoolRow[] }) {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editingSchool, setEditingSchool] = useState<AdminSchoolRow | null>(null)
  const [resettingSchool, setResettingSchool] = useState<AdminSchoolRow | null>(null)
  const [featuresSchool, setFeaturesSchool] = useState<AdminSchoolRow | null>(null)
  const [disabledFeatures, setDisabledFeatures] = useState<string[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    if (featuresSchool) {
      try {
        setDisabledFeatures(featuresSchool.disabledFeatures ? JSON.parse(featuresSchool.disabledFeatures) : [])
      } catch {
        setDisabledFeatures([])
      }
    }
  }, [featuresSchool])

  const FEATURE_LIST = [
    { key: 'roster', label: 'Student Roster' },
    { key: 'attendance', label: 'Attendance (QR)' },
    { key: 'uploads', label: 'Manage Data / Uploads' },
    { key: 'wizard', label: 'Result Wizard' },
    { key: 'export', label: 'Data Export' },
    { key: 'id_cards', label: 'ID Cards' },
    { key: 'grading', label: 'Grading Scale' },
    { key: 'feedback', label: 'Feedback' },
    { key: 'staff', label: 'Staff Management' },
    { key: 'staff_attendance', label: 'Staff Attendance' },
    { key: 'payroll', label: 'Payroll' },
    { key: 'users', label: 'Users' },
    { key: 'admissions', label: 'Admissions' },
    { key: 'lesson_plans', label: 'Lesson Plans' },
    { key: 'syllabus', label: 'Syllabus' },
    { key: 'homework', label: 'Homework' },
    { key: 'fees', label: 'Fees' },
    { key: 'finance', label: 'Finance (P&L)' },
    { key: 'branches', label: 'Branches' },
    { key: 'class_settings', label: 'Class Settings' },
    { key: 'term_marks', label: 'Term Marks Entry' },
    { key: 'materials', label: 'Class Materials' },
    { key: 'analytics', label: 'Analytics' },
    { key: 'templates', label: 'Templates' },
    { key: 'whatsapp', label: 'WhatsApp Queue' },
  ]

  const filteredSchools = initialSchools.filter((s) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return s.name.toLowerCase().includes(q) || s.username.toLowerCase().includes(q)
  })

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const formData = new FormData(form)
    setIsSubmitting(true)
    const res = await addSchool(formData)
    setIsSubmitting(false)

    if (res?.error) {
      toast.error(res.error)
      return
    }

    toast.success('School account created!')
    form.reset()
    router.refresh()
  }

  async function handleEditSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    setBusyId(editingSchool?.id || 'edit')
    const res = await updateSchoolAdminAction(formData)
    setBusyId(null)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    toast.success('School updated!')
    setEditingSchool(null)
    router.refresh()
  }

  async function handlePasswordReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    setBusyId(resettingSchool?.id || 'pw')
    const res = await resetSchoolPasswordAction(formData)
    setBusyId(null)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    toast.success('Password reset successfully!')
    setResettingSchool(null)
  }

  async function handleToggleFeature(feature: string, enabled: boolean) {
    if (!featuresSchool) return
    const fd = new FormData()
    fd.append('schoolId', featuresSchool.id)
    fd.append('feature', feature)
    fd.append('enabled', String(enabled))
    setBusyId(featuresSchool.id + feature)
    const res = await toggleSchoolFeatureAction(fd)
    setBusyId(null)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    setDisabledFeatures((prev) =>
      enabled ? prev.filter((f) => f !== feature) : prev.includes(feature) ? prev : [...prev, feature]
    )
    router.refresh()
  }

  async function handleLock(school: AdminSchoolRow, lock: boolean) {
    const fd = new FormData()
    fd.append('schoolId', school.id)
    fd.append('lock', String(lock))
    setBusyId(school.id)
    const res = await lockSchoolAction(fd)
    setBusyId(null)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    toast.success(lock ? 'Account locked' : 'Account unlocked')
    router.refresh()
  }

  async function handleDelete(school: AdminSchoolRow) {
    if (!window.confirm(`Delete "${school.name}" (@${school.username}) and ALL of its classes, students, and scores? This cannot be undone.`)) {
      return
    }
    const fd = new FormData()
    fd.append('schoolId', school.id)
    setBusyId(school.id)
    const res = await deleteSchoolAction(fd)
    setBusyId(null)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    toast.success('School deleted.')
    router.refresh()
  }

  return (
    <div className="space-y-6">
      {/* Create School Card */}
      <Card className="bg-card/60 border-border backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-xl flex items-center gap-2 text-indigo-400">
            <Building2 className="w-5 h-5" />
            Create New School Account
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Provision a new school tenant with login credentials, sender name, and subscription tier.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
            <div className="space-y-1.5">
              <Label htmlFor="name">School Name</Label>
              <Input id="name" name="name" required placeholder="e.g. Al-Noor Public School" className="bg-background border-border" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="username">Login Username</Label>
              <Input id="username" name="username" required placeholder="alnoor_admin" className="bg-background border-border" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Initial Password</Label>
              <Input id="password" name="password" type="password" required minLength={6} placeholder="Min 6 characters" className="bg-background border-border" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="senderName">WhatsApp Sender Name (Optional)</Label>
              <Input id="senderName" name="senderName" placeholder="Defaults to School Name" className="bg-background border-border" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="primaryColor">Primary Color</Label>
              <Input id="primaryColor" name="primaryColor" type="color" defaultValue="#4f46e5" className="h-10 p-1 bg-background border-border cursor-pointer" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="secondaryColor">Secondary Color</Label>
              <Input id="secondaryColor" name="secondaryColor" type="color" defaultValue="#0ea5e9" className="h-10 p-1 bg-background border-border cursor-pointer" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="planTier">Plan Tier</Label>
              <select
                id="planTier"
                name="planTier"
                defaultValue="starter"
                className="w-full h-10 px-3 rounded-md bg-background border border-border text-sm text-foreground"
              >
                <option value="free">Free</option>
                <option value="starter">Starter (PKR 4,900/mo)</option>
                <option value="pro">Pro Campus (PKR 12,900/mo)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="institutionType">Institution Type</Label>
              <select
                id="institutionType"
                name="institutionType"
                defaultValue="school"
                className="w-full h-10 px-3 rounded-md bg-background border border-border text-sm text-foreground"
              >
                <option value="school">School</option>
                <option value="college">College</option>
                <option value="academy">Academy</option>
              </select>
            </div>
            <div className="flex gap-3 items-end">
              <div className="space-y-1.5 flex-1">
                <Label htmlFor="subscriptionStatus">Status</Label>
                <select
                  id="subscriptionStatus"
                  name="subscriptionStatus"
                  defaultValue="active"
                  className="w-full h-10 px-3 rounded-md bg-background border border-border text-sm text-foreground"
                >
                  <option value="active">Active</option>
                  <option value="trialing">Trialing</option>
                </select>
              </div>
              <Button type="submit" disabled={isSubmitting} className="bg-indigo-600 hover:bg-indigo-500 text-white h-10">
                {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                Add School
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Edit School Modal/Inline Panel */}
      {editingSchool && (
        <Card className="bg-card border-indigo-500/40">
          <CardHeader>
            <CardTitle className="text-base text-indigo-300">
              Edit School: {editingSchool.name}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleEditSave} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
              <input type="hidden" name="schoolId" value={editingSchool.id} />
              <div className="space-y-1.5">
                <Label>School Name</Label>
                <Input name="name" defaultValue={editingSchool.name} required className="bg-background border-border" />
              </div>
              <div className="space-y-1.5">
                <Label>Username</Label>
                <Input name="username" defaultValue={editingSchool.username} required className="bg-background border-border" />
              </div>
              <div className="space-y-1.5">
                <Label>WhatsApp Sender Name</Label>
                <Input name="senderName" defaultValue={editingSchool.senderName || ''} className="bg-background border-border" />
              </div>
              <div className="space-y-1.5">
                <Label>Primary Color</Label>
                <Input name="primaryColor" type="color" defaultValue={editingSchool.primaryColor || '#4f46e5'} className="h-10 p-1 bg-background border-border cursor-pointer" />
              </div>
              <div className="space-y-1.5">
                <Label>Secondary Color</Label>
                <Input name="secondaryColor" type="color" defaultValue={editingSchool.secondaryColor || '#0ea5e9'} className="h-10 p-1 bg-background border-border cursor-pointer" />
              </div>
              <div className="space-y-1.5">
                <Label>Plan Tier</Label>
                <select name="planTier" defaultValue={editingSchool.planTier} className="w-full h-10 px-3 rounded-md bg-background border border-border text-sm text-foreground">
                  <option value="free">Free</option>
                  <option value="starter">Starter</option>
                  <option value="pro">Pro</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Institution Type</Label>
                <select name="institutionType" defaultValue={editingSchool.institutionType || 'school'} className="w-full h-10 px-3 rounded-md bg-background border border-border text-sm text-foreground">
                  <option value="school">School</option>
                  <option value="college">College</option>
                  <option value="academy">Academy</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Subscription Status</Label>
                <select name="subscriptionStatus" defaultValue={editingSchool.subscriptionStatus} className="w-full h-10 px-3 rounded-md bg-background border border-border text-sm text-foreground">
                  <option value="active">Active</option>
                  <option value="trialing">Trialing</option>
                  <option value="suspended">Suspended</option>
                  <option value="canceled">Canceled</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Extend Validity</Label>
                <select name="extendDays" defaultValue="0" className="w-full h-10 px-3 rounded-md bg-background border border-border text-sm text-foreground">
                  <option value="0">No change</option>
                  <option value="30">+30 Days</option>
                  <option value="90">+90 Days</option>
                  <option value="365">+1 Year</option>
                </select>
              </div>
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditingSchool(null)} className="border-border">
                  Cancel
                </Button>
                <Button type="submit" disabled={busyId === editingSchool.id} className="bg-indigo-600 hover:bg-indigo-500 text-white">
                  Save Changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Reset Password Inline Panel */}
      {resettingSchool && (
        <Card className="bg-card border-amber-500/40">
          <CardHeader>
            <CardTitle className="text-base text-amber-300">
              Reset Password for {resettingSchool.name} (@{resettingSchool.username})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordReset} className="flex flex-wrap gap-3 items-end">
              <input type="hidden" name="schoolId" value={resettingSchool.id} />
              <div className="space-y-1.5 flex-1 min-w-[220px]">
                <Label>New Password (min 6 chars)</Label>
                <Input name="newPassword" type="password" required minLength={6} className="bg-background border-border" />
              </div>
              <Button type="button" variant="outline" onClick={() => setResettingSchool(null)} className="border-border">
                Cancel
              </Button>
              <Button type="submit" disabled={busyId === resettingSchool.id} className="bg-amber-600 hover:bg-amber-500 text-white">
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Features Modal */}
      {featuresSchool && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-foreground">Feature Access — {featuresSchool.name}</h3>
              <button onClick={() => setFeaturesSchool(null)} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>
            <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2">
              {FEATURE_LIST.map((f) => {
                const enabled = !disabledFeatures.includes(f.key)
                return (
                  <label key={f.key} className="flex items-center justify-between gap-2 p-2 rounded-lg border border-border hover:bg-accent/40 cursor-pointer">
                    <span className="text-sm text-foreground">{f.label}</span>
                    <input
                      type="checkbox"
                      checked={enabled}
                      disabled={busyId === featuresSchool.id + f.key}
                      onChange={(e) => handleToggleFeature(f.key, e.target.checked)}
                      className="w-4 h-4 accent-indigo-600"
                    />
                  </label>
                )
              })}
            </div>
            <div className="p-4 border-t border-border flex justify-end">
              <Button onClick={() => setFeaturesSchool(null)} className="bg-indigo-600 hover:bg-indigo-500 text-white">Done</Button>
            </div>
          </div>
        </div>
      )}

      {/* Registered Schools Table */}
      <Card className="bg-card/60 border-border backdrop-blur-xl">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-xl">Registered Schools ({filteredSchools.length})</CardTitle>
            <CardDescription className="text-muted-foreground">
              Full control: open any school&apos;s dashboard, edit plans, reset passwords, or delete.
            </CardDescription>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search school or username..."
              className="pl-9 bg-background border-border h-9 text-sm"
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-accent/50">
                  <TableHead className="text-muted-foreground">School</TableHead>
                  <TableHead className="text-muted-foreground">Usage</TableHead>
                  <TableHead className="text-muted-foreground">Plan & Status</TableHead>
                  <TableHead className="text-muted-foreground text-right">Super Admin Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSchools.map((school) => (
                  <TableRow key={school.id} className="border-border hover:bg-accent/40">
                    <TableCell>
                      <div className="font-semibold text-foreground">{school.name}</div>
                      <div className="text-xs text-muted-foreground font-mono">@{school.username}</div>
                      <div className="text-[11px] text-muted-foreground">
                        Joined {new Date(school.createdAt).toLocaleDateString('en-GB')}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      <div>{school.studentCount} students • {school.classCount} classes</div>
                      <div className="text-muted-foreground">{school.userCount} staff/users</div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md text-xs font-bold uppercase bg-indigo-500/15 text-indigo-300">
                          {school.planTier}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          school.subscriptionStatus === 'active'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : school.subscriptionStatus === 'suspended' || school.subscriptionStatus === 'canceled'
                            ? 'bg-rose-500/15 text-rose-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}>
                          {school.subscriptionStatus}
                        </span>
                      </div>
                      {school.currentPeriodEnd && (
                        <div className="text-[11px] text-muted-foreground mt-1">
                          Until {new Date(school.currentPeriodEnd).toLocaleDateString('en-GB')}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end items-center gap-1.5 flex-wrap">
                        <form action={impersonateSchoolAction}>
                          <input type="hidden" name="schoolId" value={school.id} />
                          <Button type="submit" size="sm" className="bg-indigo-600 hover:bg-indigo-500 text-white h-8 text-xs">
                            <ExternalLink className="w-3.5 h-3.5 mr-1" />
                            Open Dashboard
                          </Button>
                        </form>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingSchool(school)}
                          className="border-border text-foreground hover:bg-accent h-9 w-9 text-xs"
                          title="Edit School & Plan"
                          aria-label="Edit school and plan"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setFeaturesSchool(school)}
                          className="border-border text-indigo-300 hover:bg-accent h-9 w-9 text-xs"
                          title="Feature Access"
                          aria-label="Manage feature access"
                        >
                          <Shield className="w-4 h-4" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyId === school.id}
                          onClick={() => handleLock(school, school.subscriptionStatus !== 'suspended')}
                          className="border-border text-amber-300 hover:bg-accent h-9 w-9 text-xs"
                          title={school.subscriptionStatus === 'suspended' ? 'Unlock Account' : 'Lock Account'}
                          aria-label="Lock or unlock account"
                        >
                          {school.subscriptionStatus === 'suspended' ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setResettingSchool(school)}
                          className="border-border text-amber-300 hover:bg-accent h-9 w-9 text-xs"
                          title="Reset School Password"
                          aria-label="Reset school password"
                        >
                          <KeyRound className="w-4 h-4" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyId === school.id}
                          onClick={() => handleDelete(school)}
                          className="border-border text-rose-400 hover:bg-rose-500/10 h-9 w-9 text-xs"
                          title="Delete School"
                          aria-label="Delete school"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredSchools.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                      No matching schools found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
