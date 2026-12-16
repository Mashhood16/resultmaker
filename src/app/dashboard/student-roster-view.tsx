'use client'

import { useState, useRef, useMemo, Fragment } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Label } from '@/components/ui/label'
import { UploadCloud, Trash2, Search, Loader2, Users, Pencil, Layers, X, Eye, EyeOff, Download, ListOrdered, Info, FileText, Hash } from 'lucide-react'
import { uploadStudentRosterAction, deleteStudentAction, editStudentAction, bulkMoveStudentsAction, toggleStudentVisibilityAction, bulkToggleVisibilityAction, setStudentStudyGroupAction, bulkSetStudyGroupAction, deleteAllStudentsInClassAction, uploadSpecificClassRosterAction, renumberClassAction, appendStudentToClassAction, bulkUpdateRollNumbersAction } from './student-actions'
import { toast } from 'sonner'
import { Student, Class } from '@prisma/client'
import * as xlsx from 'xlsx'
import { DownloadTemplateModal } from '@/components/download-template-modal'
import { EXPORT_FIELDS, BASIC_EXPORT_KEYS, EXPORT_SECTIONS, LONG_EXPORT_FIELDS } from '@/lib/student-export-fields'
import jsPDF from 'jspdf'
import { toPng, toJpeg } from 'html-to-image'
import { compareRollNumbers } from '@/lib/sort-utils'

type StudentWithClass = Student & { class: Class }

export function StudentRosterView({ initialStudents, role, school }: { initialStudents: StudentWithClass[], role?: string, school?: { name: string; logoUrl?: string | null; institutionType?: string | null } }) {
  const [students, setStudents] = useState(initialStudents)
  const collegeMode = school?.institutionType === 'college' || school?.institutionType === 'academy'
  const exportFieldsList = collegeMode ? EXPORT_FIELDS : EXPORT_FIELDS.filter(f => f.key !== 'studentPhone' && f.key !== 'studentEmail')
  const basicExportKeysList = collegeMode ? BASIC_EXPORT_KEYS : BASIC_EXPORT_KEYS.filter(k => k !== 'studentPhone' && k !== 'studentEmail')
  const [searchQuery, setSearchQuery] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [selectedClass, setSelectedClass] = useState('')
  
  // Filtering
  const [filterClass, setFilterClass] = useState('all')
  const [filterGroup, setFilterGroup] = useState<'all' | 'A' | 'B' | 'C' | 'none'>('all')
  const availableClasses = useMemo(() => {
    return Array.from(new Set(students.map(s => s.class.name))).sort()
  }, [students])

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [isPromoteModalOpen, setIsPromoteModalOpen] = useState(false)
  const [promoteTargetClass, setPromoteTargetClass] = useState('')
  const [isPromoting, setIsPromoting] = useState(false)

  // Editing
  const [editingStudent, setEditingStudent] = useState<StudentWithClass | null>(null)
     const [viewingStudent, setViewingStudent] = useState<StudentWithClass | null>(null)
   const [detailsView, setDetailsView] = useState<'basic' | 'all'>('all')
  const [editForm, setEditForm] = useState({
    name: '', urduName: '', registrationNumber: '', rollNumber: '', section: '', studyGroup: '', fatherName: '', fatherPhone: '', fatherCnic: '',
    gender: '', dateOfBirth: '', bloodGroup: '', studentCnic: '', religion: '', nationality: '', studentPhone: '', studentEmail: '', address: '', city: '',
    fatherOccupation: '', motherName: '', motherPhone: '', motherCnic: '', motherOccupation: '', guardianName: '', guardianPhone: '', guardianCnic: '', guardianRelation: '', parentEmail: '',
    admissionDate: '', previousSchool: '', studentType: '', emergencyContactName: '', emergencyContactPhone: '', emergencyContactRelation: '', allergies: '', medicalNotes: '', photoUrl: '', remarks: ''
  })
  const [isSavingEdit, setIsSavingEdit] = useState(false)
  const [isDeletingAll, setIsDeletingAll] = useState(false)
  const [isRenumbering, setIsRenumbering] = useState(false)
  const [isBulkRollOpen, setIsBulkRollOpen] = useState(false)
  const [isSavingBulkRolls, setIsSavingBulkRolls] = useState(false)
  const [bulkRollEntries, setBulkRollEntries] = useState<{ id: string; name: string; rollNumber: string }[]>([])
  
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function uploadStudentPhoto(file: File): Promise<string | null> {
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = async () => {
        const dataUrl = reader.result as string
        try {
          const res = await fetch('/api/upload', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: dataUrl }) })
          const json = await res.json()
          if (res.ok && json?.url) {
            resolve(json.url)
          } else {
            toast.error(json?.error || 'Photo upload failed')
            resolve(null)
          }
        } catch {
          toast.error('Photo upload failed')
          resolve(null)
        }
      }
      reader.onerror = () => { toast.error('Could not read file'); resolve(null) }
      reader.readAsDataURL(file)
    })
  }

  const filteredStudents = [...students].filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (s.rollNumber || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (s.registrationNumber || '').toLowerCase().includes(searchQuery.toLowerCase())
    const matchesClass = filterClass === 'all' || s.class.name === filterClass
    const matchesGroup = filterGroup === 'all'
      ? true
      : filterGroup === 'none'
      ? !s.studyGroup
      : s.studyGroup === filterGroup
    return matchesSearch && matchesClass && matchesGroup
  }).sort((a, b) => {
    const classComp = a.class.name.localeCompare(b.class.name, undefined, { numeric: true })
    if (classComp !== 0) return classComp
    return compareRollNumbers(a.rollNumber, b.rollNumber, a.name, b.name)
  })

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredStudents.length && filteredStudents.length > 0) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filteredStudents.map(s => s.id)))
    }
  }

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelectedIds(next)
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file) return

    // If they provided a class, use it as fallback. If not, the server will check for a Class column.
    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      if (selectedClass) {
        formData.append('className', selectedClass)
      }

      const result = await uploadStudentRosterAction(formData)
      if (result.success) {
        toast.success(result.message)
        window.location.reload()
      } else {
        toast.error(result.error)
      }
    } catch (error) {
      toast.error('An unexpected error occurred')
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

     const [isAddStudentOpen, setIsAddStudentOpen] = useState(false)
   const [isExportOpen, setIsExportOpen] = useState(false)
       const [exportMode, setExportMode] = useState<'combined' | 'detailed'>('combined')
    const [admissionFormMode, setAdmissionFormMode] = useState(false)
   const [exportPreset, setExportPreset] = useState<'basic' | 'all' | 'custom'>('basic')
       const [exportFields, setExportFields] = useState<string[]>(collegeMode ? ['name', 'rollNumber', 'class', 'section', 'studentPhone', 'fatherName', 'fatherPhone'] : ['name', 'rollNumber', 'class', 'section', 'fatherName', 'fatherPhone'])
   const [exportClasses, setExportClasses] = useState<string[]>([])
   const [exportSection, setExportSection] = useState('')
   const [exportRolls, setExportRolls] = useState('')
   const [exportStudentId, setExportStudentId] = useState('')
   const [isExporting, setIsExporting] = useState(false)
   const [exportReportStudents, setExportReportStudents] = useState<StudentWithClass[] | null>(null)
   const [exportReportFields, setExportReportFields] = useState<string[]>([])
   const [exportIncludeEmpty, setExportIncludeEmpty] = useState(false)
   
   const exportReportRef = useRef<HTMLDivElement>(null)
  const [addTab, setAddTab] = useState<'single' | 'bulk'>('single')
  const [singleTab, setSingleTab] = useState<'basic' | 'contact' | 'parent' | 'academic' | 'medical'>('basic')
  const emptyAddForm = {
    class: '', section: '', name: '', rollNumber: '', registrationNumber: '', urduName: '', gender: '', dateOfBirth: '', bloodGroup: '', studentCnic: '', religion: '', nationality: '', studentPhone: '', studentEmail: '', address: '', city: '', fatherName: '', fatherPhone: '', fatherCnic: '', fatherOccupation: '', motherName: '', motherPhone: '', motherCnic: '', motherOccupation: '', guardianName: '', guardianPhone: '', guardianCnic: '', guardianRelation: '', parentEmail: '', studyGroup: '', admissionDate: '', previousSchool: '', studentType: '', emergencyContactName: '', emergencyContactPhone: '', emergencyContactRelation: '', allergies: '', medicalNotes: '', photoUrl: '', remarks: ''
  }
  const [addForm, setAddForm] = useState(emptyAddForm)
  const [isAddingStudent, setIsAddingStudent] = useState(false)

  function openAddStudent() {
    setAddForm({ ...emptyAddForm, class: selectedClass.trim() || (filterClass !== 'all' ? filterClass : '') })
    setIsAddStudentOpen(true)
  }

  async function handleAddStudent() {
    if (!addForm.class.trim()) {
      toast.error('Class is required')
      return
    }
    if (!addForm.name.trim()) {
      toast.error('Student name is required')
      return
    }
    if (!addForm.fatherPhone.trim()) {
      toast.error('Phone number is required')
      return
    }
    setIsAddingStudent(true)
    try {
      const { class: cls, ...rest } = addForm
      const result = await appendStudentToClassAction(cls, rest)
      if (result.success) {
        toast.success(result.message)
        setIsAddStudentOpen(false)
        window.location.reload()
      } else {
        toast.error(result.error)
      }
    } catch (error) {
      toast.error('An unexpected error occurred')
    } finally {
      setIsAddingStudent(false)
    }
  }

  const contactInputRef = useRef<HTMLInputElement>(null)
  const [isUploadingContacts, setIsUploadingContacts] = useState(false)

  async function handleContactUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!selectedClass || selectedClass.trim() === '') {
      toast.error('Please specify a class name first (e.g., Class 6)')
      return
    }

    setIsUploadingContacts(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const { uploadContactsAction } = await import('./student-actions')
      const result = await uploadContactsAction(formData, selectedClass)
      
      if (result.success) {
        toast.success(result.message)
        window.location.reload()
      } else {
        toast.error(result.error)
      }
    } catch (error) {
      toast.error('An unexpected error occurred')
    } finally {
      setIsUploadingContacts(false)
      if (contactInputRef.current) contactInputRef.current.value = ''
    }
  }

  function downloadTemplate() {
    const ws = xlsx.utils.json_to_sheet([
      { 'Name': '', 'Class': '', 'Section': '', 'Registration Number': '', 'Roll Number': '', 'Urdu Name': '', 'Gender': '', 'Date of Birth': '', 'Blood Group': '', 'Student CNIC': '', 'Religion': '', 'Nationality': '', 'Student Phone': '', 'Student Email': '', 'Address': '', 'City': '', 'Father Name': '', 'Father Phone': '', 'Father CNIC': '', 'Father Occupation': '', 'Mother Name': '', 'Mother Phone': '', 'Mother CNIC': '', 'Mother Occupation': '', 'Guardian Name': '', 'Guardian Phone': '', 'Guardian CNIC': '', 'Guardian Relation': '', 'Parent Email': '', 'Study Group': '', 'Admission Date': '', 'Previous School': '', 'Student Type': '', 'Emergency Contact Name': '', 'Emergency Phone': '', 'Emergency Relation': '', 'Allergies': '', 'Medical Notes': '', 'Photo URL': '', 'Remarks': '' }
    ])
    const wb = xlsx.utils.book_new()
    xlsx.utils.book_append_sheet(wb, ws, 'Students')
    xlsx.writeFile(wb, `Student_Roster_Template.xlsx`)
  }

  async function handleDelete(studentId: string) {
    if (!confirm('Are you sure you want to delete this student? All their scores will be lost.')) return
    
    try {
      const result = await deleteStudentAction(studentId)
      if (result.success) {
        setStudents(prev => prev.filter(s => s.id !== studentId))
        setSelectedIds(prev => { const next = new Set(prev); next.delete(studentId); return next; })
        toast.success('Student deleted')
      } else {
        toast.error(result.error)
      }
    } catch (e) {
      toast.error('Failed to delete student')
    }
  }

  async function handleDeleteAllInClass() {
    if (filterClass === 'all') return
    const confirmation = prompt(`Type "DELETE" to confirm the deletion of ALL students in class "${filterClass}". All their scores will be permanently lost.`)
    if (confirmation !== 'DELETE') {
      if (confirmation !== null) toast.error("Confirmation text did not match. Action cancelled.")
      return
    }
    
    setIsDeletingAll(true)
    try {
      const result = await deleteAllStudentsInClassAction(filterClass)
      if (result.success) {
        toast.success(`Successfully deleted all students in class ${filterClass}`)
        window.location.reload()
      } else {
        toast.error(result.error)
      }
    } catch (e) {
      toast.error('Failed to delete all students')
    } finally {
      setIsDeletingAll(false)
    }
  }

  async function handleRenumberClass() {
    if (filterClass === 'all') return
    const confirmed = confirm(
      `Are you sure you want to renumber all students in "${filterClass}" sequentially from 1 to ${filteredStudents.length}?\n\nThis will keep their natural order and close any gaps left by students who left the class.`
    )
    if (!confirmed) return

    setIsRenumbering(true)
    try {
      const result = await renumberClassAction(filterClass)
      if (result.success) {
        toast.success(result.message)
        window.location.reload()
      } else {
        toast.error(result.error)
      }
    } catch (e: any) {
      toast.error(e?.message || 'Failed to renumber class')
    } finally {
      setIsRenumbering(false)
    }
  }

  function openBulkRollEdit() {
    const list = students
      .filter(s => s.class.name === filterClass)
      .sort((a, b) => compareRollNumbers(a.rollNumber, b.rollNumber, a.name, b.name))
      .map(s => ({ id: s.id, name: s.name, rollNumber: s.rollNumber || '' }))
    setBulkRollEntries(list)
    setIsBulkRollOpen(true)
  }

  async function handleSaveBulkRolls() {
    if (bulkRollEntries.length === 0) return
    setIsSavingBulkRolls(true)
    try {
      const updates = bulkRollEntries.map(e => ({ studentId: e.id, rollNumber: e.rollNumber }))
      const res = await bulkUpdateRollNumbersAction(filterClass, updates)
      if (res.success) {
        toast.success(res.message)
        setIsBulkRollOpen(false)
        window.location.reload()
      } else {
        toast.error(res.error)
      }
    } catch (e) {
      toast.error('Failed to update roll numbers')
    } finally {
      setIsSavingBulkRolls(false)
    }
  }

  async function handleToggleVisibility(studentId: string, currentVis: boolean) {
    try {
      // Optimistic UI update
      setStudents(prev => prev.map(s => s.id === studentId ? { ...s, showInLeaderboard: !currentVis } : s))
      const result = await toggleStudentVisibilityAction(studentId, !currentVis)
      if (result.success) {
        toast.success(currentVis ? 'Hidden from leaderboard' : 'Published to leaderboard')
      } else {
        // Revert on failure
        setStudents(prev => prev.map(s => s.id === studentId ? { ...s, showInLeaderboard: currentVis } : s))
        toast.error(result.error)
      }
    } catch (e) {
      setStudents(prev => prev.map(s => s.id === studentId ? { ...s, showInLeaderboard: currentVis } : s))
      toast.error('Failed to update visibility')
    }
  }

  async function handleBulkVisibility(isVisible: boolean) {
    if (selectedIds.size === 0) return
    const idsArray = Array.from(selectedIds)
    try {
      // Optimistic UI update
      setStudents(prev => prev.map(s => selectedIds.has(s.id) ? { ...s, showInLeaderboard: isVisible } : s))
      const result = await bulkToggleVisibilityAction(idsArray, isVisible)
      if (result.success) {
        toast.success(`Successfully ${isVisible ? 'published' : 'hidden'} ${selectedIds.size} students.`)
      } else {
        // Ideally we would revert carefully, but reloading is safer for bulk failure
        toast.error(result.error)
        window.location.reload()
      }
    } catch (e) {
      toast.error('Failed to update visibility')
      window.location.reload()
    }
  }

  async function handleSetStudyGroup(studentId: string, nextGroup: 'A' | 'B' | 'C' | null) {
    const prevStudent = students.find(s => s.id === studentId)
    const prevGroup = prevStudent?.studyGroup ?? null
    try {
      setStudents(prev => prev.map(s => s.id === studentId ? { ...s, studyGroup: nextGroup } : s))
      const result = await setStudentStudyGroupAction(studentId, nextGroup)
      if (result.success) {
        toast.success(nextGroup ? `Assigned to Group ${nextGroup}` : 'Removed from group')
      } else {
        setStudents(prev => prev.map(s => s.id === studentId ? { ...s, studyGroup: prevGroup } : s))
        toast.error(result.error)
      }
    } catch {
      setStudents(prev => prev.map(s => s.id === studentId ? { ...s, studyGroup: prevGroup } : s))
      toast.error('Failed to update group')
    }
  }

  async function handleBulkSetStudyGroup(nextGroup: 'A' | 'B' | 'C' | null) {
    if (selectedIds.size === 0) return
    const idsArray = Array.from(selectedIds)
    try {
      setStudents(prev => prev.map(s => selectedIds.has(s.id) ? { ...s, studyGroup: nextGroup } : s))
      const result = await bulkSetStudyGroupAction(idsArray, nextGroup)
      if (result.success) {
        toast.success(
          nextGroup
            ? `Assigned ${selectedIds.size} student(s) to Group ${nextGroup}.`
            : `Cleared group for ${selectedIds.size} student(s).`
        )
      } else {
        toast.error(result.error)
        window.location.reload()
      }
    } catch {
      toast.error('Failed to update groups')
      window.location.reload()
    }
  }

  function openEditModal(student: StudentWithClass) {
    setEditingStudent(student)
    const fmt = (v: any) => (v == null ? '' : (v instanceof Date ? v.toISOString().slice(0, 10) : String(v)))
    setEditForm({
      name: student.name,
      urduName: student.urduName || '',
      registrationNumber: student.registrationNumber || '',
      rollNumber: student.rollNumber || '',
      section: student.section || '',
      studyGroup: student.studyGroup || '',
      fatherName: student.fatherName || '',
      fatherPhone: student.fatherPhone || '',
      fatherCnic: student.fatherCnic || '',
      gender: student.gender || '',
      dateOfBirth: fmt(student.dateOfBirth),
      bloodGroup: student.bloodGroup || '',
      studentCnic: student.studentCnic || '',
      religion: student.religion || '',
      nationality: student.nationality || '',
      studentPhone: student.studentPhone || '',
      studentEmail: student.studentEmail || '',
      address: student.address || '',
      city: student.city || '',
      fatherOccupation: student.fatherOccupation || '',
      motherName: student.motherName || '',
      motherPhone: student.motherPhone || '',
      motherCnic: student.motherCnic || '',
      motherOccupation: student.motherOccupation || '',
      guardianName: student.guardianName || '',
      guardianPhone: student.guardianPhone || '',
      guardianCnic: student.guardianCnic || '',
      guardianRelation: student.guardianRelation || '',
      parentEmail: student.parentEmail || '',
      admissionDate: fmt(student.admissionDate),
      previousSchool: student.previousSchool || '',
      studentType: student.studentType || '',
      emergencyContactName: student.emergencyContactName || '',
      emergencyContactPhone: student.emergencyContactPhone || '',
      emergencyContactRelation: student.emergencyContactRelation || '',
      allergies: student.allergies || '',
      medicalNotes: student.medicalNotes || '',
      photoUrl: student.photoUrl || '',
      remarks: student.remarks || ''
    })
  }

  async function handleSaveEdit() {
    if (!editingStudent) return
    setIsSavingEdit(true)
    try {
      const res = await editStudentAction(editingStudent.id, editForm)
      if (res.success) {
        toast.success(res.message || 'Student updated successfully')
        setEditingStudent(null)
        window.location.reload()
      } else {
        toast.error(res.error)
      }
    } catch (e) {
      toast.error('Failed to update student')
    } finally {
      setIsSavingEdit(false)
    }
  }

  async function handleBulkPromote() {
    if (selectedIds.size === 0 || !promoteTargetClass.trim()) return
    if (!confirm(`Are you sure you want to move ${selectedIds.size} students to ${promoteTargetClass}?`)) return

    setIsPromoting(true)
    try {
      const idsArray = Array.from(selectedIds)
      const res = await bulkMoveStudentsAction(idsArray, promoteTargetClass)
      if (res.success) {
        toast.success(`Successfully moved ${selectedIds.size} students to ${promoteTargetClass}`)
        window.location.reload()
      } else {
        toast.error(res.error)
      }
    } catch (e) {
      toast.error('Failed to promote students')
    } finally {
      setIsPromoting(false)
      setIsPromoteModalOpen(false)
    }
  }

  const handleExportPDF = async () => {
    setIsExportOpen(false)
    setIsExporting(true)
    const toastId = toast.loading('Generating PDF...')
    try {
      const keys = exportPreset === 'basic' ? basicExportKeysList : exportPreset === 'all' ? exportFieldsList.map(f => f.key) : exportFields
      // Filter students
      let list = [...students]
      if (exportStudentId) list = list.filter(s => s.id === exportStudentId)
      if (exportClasses.length) list = list.filter(s => exportClasses.includes(s.class.name))
      if (exportSection.trim()) list = list.filter(s => (s.section || '') === exportSection.trim())
      if (exportRolls.trim()) {
        const rolls = exportRolls.split(',').map(x => x.trim()).filter(Boolean)
        list = list.filter(s => rolls.includes(s.rollNumber || ''))
      }
      if (list.length === 0) throw new Error('No students match the selected filters')

      setExportReportFields(keys)
      setExportReportStudents(list)
      // Wait for hidden DOM to render
      await document.fonts.ready
      const waitForEl = async (selector: string, timeout = 5000) => {
        const start = Date.now()
        while (Date.now() - start < timeout) {
          if (document.querySelector(selector)) return true
          await new Promise(r => setTimeout(r, 50))
        }
        return false
      }
      const waitSelector = exportMode === 'combined' ? '#roster-export-header' : '#roster-card-0'
      const found = await waitForEl(waitSelector)
      if (!found) throw new Error('Export report did not render in time')

      const JsPDFConstructor = typeof jsPDF === 'function' ? jsPDF : (window as any).jspdf?.jsPDF || (jsPDF as any).jsPDF
      if (!JsPDFConstructor) throw new Error('jsPDF is not loaded correctly')

      toast.loading('Capturing report...', { id: toastId })
      const pdf = new JsPDFConstructor('p', 'pt', 'a4')
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()
      const bgHex = '#ffffff'
      const margin = 24

      const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image()
        img.onload = () => resolve(img)
        img.onerror = reject
        img.src = src
      })

      // Capture school header once for combined mode; detailed cards include branding.
      let headerImg: string | null = null
      let headerPdfH = 0
      if (exportMode === 'combined') {
        const headerEl = document.getElementById('roster-export-header')!
        headerImg = await toJpeg(headerEl, { pixelRatio: 1, quality: 0.85, backgroundColor: bgHex, cacheBust: true })
        const headerRect = headerEl.getBoundingClientRect()
        const headerCssW = headerRect.width || headerEl.scrollWidth || 900
        const headerCssH = headerRect.height || headerEl.scrollHeight
        headerPdfH = (headerCssH * pdfWidth) / headerCssW
      }

      if (exportMode === 'combined') {
        const tableEl = document.getElementById('roster-export-combined')!
        const tableImg = await toJpeg(tableEl, { pixelRatio: 1, quality: 0.8, backgroundColor: bgHex, cacheBust: true })
        const tableRect = tableEl.getBoundingClientRect()
        const cssWidth = tableRect.width || tableEl.scrollWidth || 900
        const cssHeight = tableRect.height || tableEl.scrollHeight
        const loadedImg = await loadImage(tableImg)
        const scaleY = loadedImg.naturalHeight / cssHeight

        const availPdfH = pdfHeight - headerPdfH - margin * 2 - 8
        const pageMaxCssH = (availPdfH * cssWidth) / pdfWidth

        const rowElements = Array.from(tableEl.querySelectorAll('tbody tr'))
        const rowBounds = rowElements.map((tr) => {
          const r = tr.getBoundingClientRect()
          return { top: r.top - tableRect.top, bottom: r.bottom - tableRect.top }
        })
        const slices: Array<{ startY: number; endY: number }> = []
        let sliceStart = 0
        while (sliceStart < cssHeight - 1) {
          const maxEnd = sliceStart + pageMaxCssH
          if (maxEnd >= cssHeight) {
            slices.push({ startY: sliceStart, endY: cssHeight })
            break
          }
          let safeEnd = sliceStart
          for (const row of rowBounds) {
            if (row.bottom <= maxEnd && row.bottom > safeEnd) safeEnd = row.bottom
          }
          if (safeEnd <= sliceStart) safeEnd = maxEnd
          slices.push({ startY: sliceStart, endY: safeEnd })
          sliceStart = safeEnd
        }

        for (let idx = 0; idx < slices.length; idx++) {
          if (idx > 0) pdf.addPage()
          pdf.setFillColor(bgHex)
          pdf.rect(0, 0, pdfWidth, pdfHeight, 'F')
          if (headerImg) pdf.addImage(headerImg, 'JPEG', 0, margin, pdfWidth, headerPdfH)
          const { startY, endY } = slices[idx]
          const sliceCssH = endY - startY
          if (sliceCssH <= 0) continue
          const srcY = Math.round(startY * scaleY)
          const srcH = Math.min(loadedImg.naturalHeight - srcY, Math.max(1, Math.round(sliceCssH * scaleY)))
          const sliceCanvas = document.createElement('canvas')
          sliceCanvas.width = loadedImg.naturalWidth
          sliceCanvas.height = srcH
          const ctx = sliceCanvas.getContext('2d')
          if (ctx) {
            ctx.fillStyle = bgHex
            ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height)
            ctx.drawImage(loadedImg, 0, srcY, loadedImg.naturalWidth, srcH, 0, 0, loadedImg.naturalWidth, srcH)
          }
          const pdfSliceH = (sliceCssH * pdfWidth) / cssWidth
          pdf.addImage(sliceCanvas.toDataURL('image/jpeg', 0.85), 'JPEG', 0, margin + headerPdfH + 8, pdfWidth, pdfSliceH)
        }
      } else {
        // Capture each student card (per-card capture is reliable for tall content).
        const cardImages = await Promise.all(list.map(async (_, i) => {
          const el = document.getElementById(`roster-card-${i}`)
          if (!el) return ''
          return await toJpeg(el, { pixelRatio: 1, quality: 0.8, backgroundColor: bgHex, cacheBust: true })
        }))
        for (let i = 0; i < list.length; i++) {
          if (i > 0) pdf.addPage()
          pdf.setFillColor(bgHex)
          pdf.rect(0, 0, pdfWidth, pdfHeight, 'F')
          const imgData = cardImages[i]
          if (!imgData) continue
          const el = document.getElementById(`roster-card-${i}`)!
          const elRect = el.getBoundingClientRect()
          const cssWidth = elRect.width || el.scrollWidth || 400
          const cssHeight = elRect.height || el.scrollHeight
          const imgHeight = (cssHeight * pdfWidth) / cssWidth
          const availH = pdfHeight - margin * 2
          if (imgHeight <= availH) {
            pdf.addImage(imgData, 'JPEG', 0, margin, pdfWidth, imgHeight)
          } else {
            const scale = availH / imgHeight
            const w = pdfWidth * scale
            const x = (pdfWidth - w) / 2
            pdf.addImage(imgData, 'JPEG', x, margin, w, availH)
          }
        }
      }

      pdf.save('Student_Roster.pdf')
      toast.success('Exported student roster PDF!', { id: toastId })
    } catch (e: any) {
      console.error(e)
      toast.error(`Export failed: ${e?.message || e}`, { id: toastId, duration: 5000 })
    } finally {
      setIsExporting(false)
      setExportReportStudents(null)
    }
  }

  const handleGenerateAdmissionForm = async () => {
    setIsExporting(true)
    const toastId = toast.loading('Generating admission form...')
    try {
      const blankStudent: any = { id: 'admission-blank', name: '', class: { name: '' }, section: '', rollNumber: '', registrationNumber: '' }
      setAdmissionFormMode(true)
      setExportMode('detailed')
      setExportIncludeEmpty(true)
      setExportReportFields(exportFieldsList.map(f => f.key))
      setExportReportStudents([blankStudent])
      await document.fonts.ready
      const waitForEl = async (selector: string, timeout = 5000) => {
        const start = Date.now()
        while (Date.now() - start < timeout) {
          if (document.querySelector(selector)) return true
          await new Promise(r => setTimeout(r, 50))
        }
        return false
      }
      const found = await waitForEl('#roster-card-0')
      if (!found) throw new Error('Admission form did not render in time')

      const JsPDFConstructor = typeof jsPDF === 'function' ? jsPDF : (window as any).jspdf?.jsPDF || (jsPDF as any).jsPDF
      if (!JsPDFConstructor) throw new Error('jsPDF is not loaded correctly')

      toast.loading('Capturing form...', { id: toastId })
      const pdf = new JsPDFConstructor('p', 'pt', 'a4')
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()
      const bgHex = '#ffffff'
      const margin = 24
      const el = document.getElementById('roster-card-0')!
      const imgData = await toJpeg(el, { pixelRatio: 1, quality: 0.85, backgroundColor: bgHex, cacheBust: true })
      const elRect = el.getBoundingClientRect()
      const cssWidth = elRect.width || el.scrollWidth || 900
      const cssHeight = elRect.height || el.scrollHeight
      const imgHeight = (cssHeight * pdfWidth) / cssWidth
      const availH = pdfHeight - margin * 2
      pdf.setFillColor(bgHex)
      pdf.rect(0, 0, pdfWidth, pdfHeight, 'F')
      if (imgHeight <= availH) {
        pdf.addImage(imgData, 'JPEG', 0, margin, pdfWidth, imgHeight)
      } else {
        const scale = availH / imgHeight
        const w = pdfWidth * scale
        const x = (pdfWidth - w) / 2
        pdf.addImage(imgData, 'JPEG', x, margin, w, availH)
      }
      pdf.save('Admission_Form.pdf')
      toast.success('Generated admission form!', { id: toastId })
    } catch (e: any) {
      console.error(e)
      toast.error(`Failed: ${e?.message || e}`, { id: toastId, duration: 5000 })
    } finally {
      setIsExporting(false)
      setExportReportStudents(null)
      setAdmissionFormMode(false)
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700 w-full relative">
      
      {/* Top Action Bar */}
      <div className="bg-card/60 p-4 rounded-xl border border-border space-y-4">
        {/* Filters row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
          <div className="relative col-span-2 sm:col-span-2">
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, roll no, or reg no..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-background border-border text-foreground"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Class</label>
            <Select value={filterClass} onValueChange={(v) => setFilterClass(v ?? '')}>
              <SelectTrigger className="bg-background border-border text-foreground" aria-label="Filter by class">
                <SelectValue placeholder="All Classes">
                  {filterClass === 'all' ? 'All Classes' : filterClass}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="bg-popover border-border text-foreground">
                <SelectItem value="all">All Classes</SelectItem>
                {availableClasses.map(c => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Group</label>
            <Select value={filterGroup} onValueChange={(v) => setFilterGroup(v as any)}>
              <SelectTrigger className="bg-background border-border text-foreground" aria-label="Filter by group">
                <SelectValue placeholder="All Groups">
                  {filterGroup === 'all' ? 'All Groups' : filterGroup === 'none' ? 'No Group' : `Group ${filterGroup}`}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="bg-popover border-border text-foreground">
                <SelectItem value="all">All Groups</SelectItem>
                <SelectItem value="A">Group A</SelectItem>
                <SelectItem value="B">Group B</SelectItem>
                <SelectItem value="C">Group C</SelectItem>
                <SelectItem value="none">No Group</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {filterClass !== 'all' && (
            <div className="flex items-end gap-2 col-span-2 sm:col-span-2">
              <Button
                variant="outline"
                onClick={openBulkRollEdit}
                disabled={isRenumbering || isDeletingAll}
                className="h-10 border-primary/40 text-primary hover:bg-primary/10 font-medium"
                title="Edit roll numbers for all students in this class at once"
              >
                <Hash className="w-4 h-4 mr-2" />
                Edit Roll Nos
              </Button>
              <Button
                variant="outline"
                onClick={handleRenumberClass}
                disabled={isRenumbering || isDeletingAll}
                className="h-10 border-primary/40 text-primary hover:bg-primary/10 font-medium"
                title="Renumber all students in this class sequentially (1, 2, 3...) closing any gaps from departed students"
              >
                {isRenumbering ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ListOrdered className="w-4 h-4 mr-2" />}
                Renumber
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteAllInClass}
                disabled={isDeletingAll || isRenumbering}
                className="h-10"
              >
                {isDeletingAll ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
                Delete All
              </Button>
            </div>
          )}
        </div>

        {/* Actions row */}
        <div className="flex flex-wrap gap-2 items-center justify-end">
          <input
            type="file"
            accept=".xlsx, .xls, .csv"
            ref={fileInputRef}
            className="hidden"
            onChange={handleFileUpload}
            disabled={isUploading}
          />
          <Button
            onClick={() => { setAddTab('single'); openAddStudent(); }}
            className="font-bold whitespace-nowrap h-10 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Users className="w-4 h-4 mr-2" />
            Add Students
          </Button>
          <Button
            variant="outline"
            onClick={() => setIsExportOpen(true)}
            className="font-bold whitespace-nowrap h-10"
          >
            <Download className="w-4 h-4 mr-2" />
            Export PDF
          </Button>
          <Button
            variant="outline"
            onClick={handleGenerateAdmissionForm}
            className="font-bold whitespace-nowrap h-10"
          >
            <FileText className="w-4 h-4 mr-2" />
            Admission Form
          </Button>
        </div>
      </div>

      {selectedIds.size > 0 && (
        <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 flex flex-wrap gap-4 justify-between items-center animate-in slide-in-from-top-2">
          <div className="text-primary font-medium px-2">
            {selectedIds.size} student{selectedIds.size > 1 ? 's' : ''} selected
          </div>
          <div className="flex flex-wrap gap-2">
            <Button 
              variant="outline" 
              className="bg-emerald-500/15 text-emerald-500 border-emerald-500/30 hover:bg-emerald-500/25 font-semibold"
              onClick={() => handleBulkSetStudyGroup('A')}
            >
              Group A
            </Button>
            <Button 
              variant="outline" 
              className="bg-amber-500/15 text-amber-500 border-amber-500/30 hover:bg-amber-500/25 font-semibold"
              onClick={() => handleBulkSetStudyGroup('B')}
            >
              Group B
            </Button>
            <Button 
              variant="outline" 
              className="bg-sky-500/15 text-sky-500 border-sky-500/30 hover:bg-sky-500/25 font-semibold"
              onClick={() => handleBulkSetStudyGroup('C')}
            >
              Group C
            </Button>
            <Button 
              variant="outline" 
              className="bg-secondary text-secondary-foreground border-border hover:bg-secondary/80"
              onClick={() => handleBulkSetStudyGroup(null)}
            >
              Clear Group
            </Button>
            <Button 
              variant="outline" 
              className="bg-primary/20 text-primary border-primary/30 hover:bg-primary/30 hover:text-primary"
              onClick={() => handleBulkVisibility(true)}
            >
              <Eye className="w-4 h-4 mr-2" />
              Publish
            </Button>
            <Button 
              variant="outline" 
              className="bg-secondary text-secondary-foreground border-border hover:bg-secondary/80 hover:text-foreground"
              onClick={() => handleBulkVisibility(false)}
            >
              <EyeOff className="w-4 h-4 mr-2" />
              Hide
            </Button>
            {role !== 'teacher' && (
              <Button 
                variant="outline" 
                className="bg-accent/20 text-accent-foreground border-accent/30 hover:bg-accent/30"
                onClick={() => setIsPromoteModalOpen(true)}
              >
                <Layers className="w-4 h-4 mr-2" />
                Promote
              </Button>
            )}
          </div>
        </div>
      )}

      <Card className="bg-card/60 border-border overflow-hidden">
        <CardHeader className="bg-background/20 border-b border-border">
          <CardTitle className="flex items-center text-xl text-foreground">
            <Users className="w-5 h-5 mr-2 text-primary" />
            Master Student Roster
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            {filteredStudents.length} Students {filterClass !== 'all' ? `in ${filterClass}` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table className="min-w-[640px]">
              <TableHeader className="bg-background/40">
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="w-12 text-center">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 cursor-pointer accent-primary"
                      checked={selectedIds.size === filteredStudents.length && filteredStudents.length > 0}
                      onChange={toggleSelectAll}
                    />
                  </TableHead>
                  <TableHead className="text-muted-foreground">Reg No.</TableHead>
                  <TableHead className="text-muted-foreground">Roll No.</TableHead>
                  <TableHead className="text-muted-foreground font-bold">Name</TableHead>
                  <TableHead className="text-muted-foreground font-bold hidden md:table-cell">Urdu Name</TableHead>
                  <TableHead className="text-muted-foreground">Class</TableHead>
                  <TableHead className="text-muted-foreground text-center">Group</TableHead>
                  <TableHead className="text-muted-foreground text-center">Leaderboard</TableHead>
                  <TableHead className="text-muted-foreground">Father&apos;s Name</TableHead>
                  <TableHead className="text-muted-foreground">Contact</TableHead>
                  <TableHead className="text-right text-muted-foreground">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                      No students found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredStudents.map((student) => (
                    <TableRow key={student.id} className="border-border hover:bg-accent/30 transition-colors">
                      <TableCell className="text-center">
                        <input 
                          type="checkbox" 
                          className="w-4 h-4 cursor-pointer accent-primary"
                          checked={selectedIds.has(student.id)}
                          onChange={() => toggleSelect(student.id)}
                        />
                      </TableCell>
                      <TableCell className="text-muted-foreground font-mono text-xs">{student.registrationNumber || '-'}</TableCell>
                      <TableCell className="text-muted-foreground font-mono">{student.rollNumber || '-'}</TableCell>
                      <TableCell className="font-semibold text-foreground">{student.name}</TableCell>
                      <TableCell className="font-semibold text-foreground hidden md:table-cell" dir="rtl">{student.urduName || '-'}</TableCell>
                      <TableCell className="text-muted-foreground">
                        <span className="bg-muted px-2 py-1 rounded text-xs">{student.class.name}</span>
                      </TableCell>
                      <TableCell className="text-center">
                        <select
                          value={student.studyGroup || ''}
                          onChange={(e) => {
                            const val = e.target.value
                            handleSetStudyGroup(student.id, val === 'A' || val === 'B' || val === 'C' ? val : null)
                          }}
                          className={`h-8 px-2 rounded-lg border text-xs font-bold bg-background cursor-pointer focus:outline-none focus:ring-2 focus:ring-ring ${
                            student.studyGroup === 'A'
                              ? 'border-emerald-500/50 text-emerald-500'
                              : student.studyGroup === 'B'
                              ? 'border-amber-500/50 text-amber-500'
                              : student.studyGroup === 'C'
                              ? 'border-sky-500/50 text-sky-500'
                              : 'border-border text-muted-foreground'
                          }`}
                          aria-label={`Assign group for ${student.name}`}
                        >
                          <option value="">None</option>
                          <option value="A">Group A</option>
                          <option value="B">Group B</option>
                          <option value="C">Group C</option>
                        </select>
                      </TableCell>
                      <TableCell className="text-center">
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => handleToggleVisibility(student.id, student.showInLeaderboard)}
                          className={`h-8 w-8 ${student.showInLeaderboard ? 'text-primary hover:text-primary hover:bg-primary/10' : 'text-muted-foreground hover:text-muted-foreground hover:bg-accent'}`}
                          title={student.showInLeaderboard ? "Visible on Leaderboard" : "Hidden from Leaderboard"}
                        >
                          {student.showInLeaderboard ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        </Button>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{student.fatherName || '-'}</TableCell>
                      <TableCell className="text-muted-foreground font-mono text-xs">{student.fatherPhone || '-'}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setViewingStudent(student)}
                            className="text-muted-foreground hover:text-primary hover:bg-primary/10 h-8 w-8"
                            title="View all details"
                          >
                            <Info className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditModal(student)}
                            className="text-muted-foreground hover:text-primary hover:bg-primary/10 h-8 w-8"
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => handleDelete(student.id)}
                            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 h-8 w-8"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Edit Student Modal Overlay */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in">
          <Card className="w-full max-w-3xl bg-card border-border shadow-2xl max-h-[90vh] overflow-y-auto overflow-x-hidden">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
              <CardTitle className="text-foreground text-lg">Edit Student</CardTitle>
              <Button variant="ghost" size="icon" onClick={() => setEditingStudent(null)} className="h-8 w-8 text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="space-y-2">
                <Label className="text-muted-foreground">Student Name <span className="text-destructive">*</span></Label>
                <Input className="bg-background border-border text-foreground" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label className="text-muted-foreground">Urdu Name</Label>
                <Input className="bg-background border-border text-foreground" value={editForm.urduName} onChange={e => setEditForm({...editForm, urduName: e.target.value})} dir="rtl" />
              </div>
              <div className="[&_label]:whitespace-nowrap" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)', gap: '0.75rem', minWidth: 0, width: '100%' }}>
                <div className="space-y-2">
                  <Label className="text-muted-foreground">Roll Number</Label>
                  <Input className="bg-background border-border text-foreground" value={editForm.rollNumber} onChange={e => setEditForm({...editForm, rollNumber: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label className="text-muted-foreground">Section</Label>
                  <Input className="bg-background border-border text-foreground" value={editForm.section} onChange={e => setEditForm({...editForm, section: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label className="text-muted-foreground">Study Group</Label>
                  <select
                    className="w-full h-10 px-3 rounded-md border border-border bg-background text-foreground text-sm"
                    value={editForm.studyGroup}
                    onChange={e => setEditForm({...editForm, studyGroup: e.target.value})}
                  >
                    <option value="">None</option>
                    <option value="A">Group A</option>
                    <option value="B">Group B</option>
                    <option value="C">Group C</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-muted-foreground">Registration Number <span className="text-destructive">*</span></Label>
                <Input className="bg-background border-border text-foreground" value={editForm.registrationNumber} onChange={e => setEditForm({...editForm, registrationNumber: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label className="text-muted-foreground">Father&apos;s Name</Label>
                <Input className="bg-background border-border text-foreground" value={editForm.fatherName} onChange={e => setEditForm({...editForm, fatherName: e.target.value})} />
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-muted-foreground">Parent Contact Numbers <span className="text-destructive">*</span></Label>
                  <span className="text-[10px] text-primary font-medium">Multiple allowed</span>
                </div>
                <Input 
                  className="bg-card border-border text-foreground" 
                  value={editForm.fatherPhone} 
                  placeholder="e.g. 03001234567, 03217654321"
                  onChange={e => setEditForm({...editForm, fatherPhone: e.target.value})} 
                />
                <p className="text-[11px] text-muted-foreground">
                  Separate multiple numbers with commas or slashes. Messages will be sent to all numbers.
                </p>
              </div>
              <div className="space-y-2">
                <Label className="text-muted-foreground">Father&apos;s CNIC</Label>
                <Input className="bg-card border-border text-foreground" value={editForm.fatherCnic} onChange={e => setEditForm({...editForm, fatherCnic: e.target.value})} />
              </div>

              <div className="pt-2 border-t border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Personal & contact</p>
                <div className="[&_label]:whitespace-nowrap" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '0.75rem', minWidth: 0, width: '100%' }}>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Gender</Label>
                    <select className="w-full h-10 px-3 rounded-md border border-border bg-background text-foreground text-sm" value={editForm.gender} onChange={e => setEditForm({...editForm, gender: e.target.value})}>
                      <option value="">-</option><option>Male</option><option>Female</option><option>Other</option>
                    </select>
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Date of birth</Label>
                    <Input type="date" className="bg-card border-border text-foreground" value={editForm.dateOfBirth} onChange={e => setEditForm({...editForm, dateOfBirth: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Blood group</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.bloodGroup} onChange={e => setEditForm({...editForm, bloodGroup: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Student CNIC / B-form</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.studentCnic} onChange={e => setEditForm({...editForm, studentCnic: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Religion</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.religion} onChange={e => setEditForm({...editForm, religion: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Nationality</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.nationality} onChange={e => setEditForm({...editForm, nationality: e.target.value})} />
                  </div>
                  {collegeMode && (
                    <>
                      <div className="space-y-1"><Label className="text-muted-foreground text-xs">Student phone</Label>
                        <Input className="bg-card border-border text-foreground" value={editForm.studentPhone} onChange={e => setEditForm({...editForm, studentPhone: e.target.value})} />
                      </div>
                      <div className="space-y-1"><Label className="text-muted-foreground text-xs">Student email</Label>
                        <Input className="bg-card border-border text-foreground" value={editForm.studentEmail} onChange={e => setEditForm({...editForm, studentEmail: e.target.value})} />
                      </div>
                    </>
                  )}
                  <div className="space-y-1" style={{ gridColumn: '1 / -1' }}><Label className="text-muted-foreground text-xs">Address</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.address} onChange={e => setEditForm({...editForm, address: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">City</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.city} onChange={e => setEditForm({...editForm, city: e.target.value})} />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Parent / guardian</p>
                <div className="[&_label]:whitespace-nowrap" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '0.75rem', minWidth: 0, width: '100%' }}>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Father occupation</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.fatherOccupation} onChange={e => setEditForm({...editForm, fatherOccupation: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Mother name</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.motherName} onChange={e => setEditForm({...editForm, motherName: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Mother phone</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.motherPhone} onChange={e => setEditForm({...editForm, motherPhone: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Mother CNIC</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.motherCnic} onChange={e => setEditForm({...editForm, motherCnic: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Mother occupation</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.motherOccupation} onChange={e => setEditForm({...editForm, motherOccupation: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Guardian name</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.guardianName} onChange={e => setEditForm({...editForm, guardianName: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Guardian phone</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.guardianPhone} onChange={e => setEditForm({...editForm, guardianPhone: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Guardian CNIC</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.guardianCnic} onChange={e => setEditForm({...editForm, guardianCnic: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Guardian relation</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.guardianRelation} onChange={e => setEditForm({...editForm, guardianRelation: e.target.value})} />
                  </div>
                  <div className="space-y-1" style={{ gridColumn: '1 / -1' }}><Label className="text-muted-foreground text-xs">Parent email</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.parentEmail} onChange={e => setEditForm({...editForm, parentEmail: e.target.value})} />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Academic</p>
                <div className="[&_label]:whitespace-nowrap" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '0.75rem', minWidth: 0, width: '100%' }}>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Admission date</Label>
                    <Input type="date" className="bg-card border-border text-foreground" value={editForm.admissionDate} onChange={e => setEditForm({...editForm, admissionDate: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Previous school</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.previousSchool} onChange={e => setEditForm({...editForm, previousSchool: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Student type</Label>
                    <select className="w-full h-10 px-3 rounded-md border border-border bg-background text-foreground text-sm" value={editForm.studentType} onChange={e => setEditForm({...editForm, studentType: e.target.value})}>
                      <option value="">-</option><option>Day scholar</option><option>Hosteller</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Emergency & medical</p>
                <div className="[&_label]:whitespace-nowrap" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '0.75rem', minWidth: 0, width: '100%' }}>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Emergency contact name</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.emergencyContactName} onChange={e => setEditForm({...editForm, emergencyContactName: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Emergency phone</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.emergencyContactPhone} onChange={e => setEditForm({...editForm, emergencyContactPhone: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Emergency relation</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.emergencyContactRelation} onChange={e => setEditForm({...editForm, emergencyContactRelation: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label className="text-muted-foreground text-xs">Allergies</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.allergies} onChange={e => setEditForm({...editForm, allergies: e.target.value})} />
                  </div>
                  <div className="space-y-1" style={{ gridColumn: '1 / -1' }}><Label className="text-muted-foreground text-xs">Medical notes</Label>
                    <Input className="bg-card border-border text-foreground" value={editForm.medicalNotes} onChange={e => setEditForm({...editForm, medicalNotes: e.target.value})} />
                  </div>
                  <div className="space-y-1" style={{ gridColumn: '1 / -1' }}><Label className="text-muted-foreground text-xs">Student Photo</Label>
                    <div className="flex items-center gap-3">
                      {editForm.photoUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={editForm.photoUrl} alt="student" style={{ height: 56, width: 56, objectFit: 'cover', borderRadius: 6, border: '1px solid #cbd5e1' }} />
                      )}
                      <input type="file" accept="image/*" onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        const url = await uploadStudentPhoto(file)
                        if (url) setEditForm(prev => ({ ...prev, photoUrl: url }))
                        e.target.value = ''
                      }} />
                    </div>
                  </div>
                </div>
              </div>

              <Button className="w-full bg-primary hover:bg-primary/90 text-black font-bold mt-4" onClick={handleSaveEdit} disabled={isSavingEdit}>
                {isSavingEdit ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Bulk Promote Modal Overlay */}
      {isPromoteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in">
          <Card className="w-full max-w-sm bg-card border-border shadow-2xl">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
              <CardTitle className="text-foreground text-lg">Bulk Move Class</CardTitle>
              <Button variant="ghost" size="icon" onClick={() => setIsPromoteModalOpen(false)} className="h-8 w-8 text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="text-muted-foreground text-sm">
                You are about to move <strong>{selectedIds.size} selected students</strong> to a new class. This is useful for year-end promotions.
              </div>
              <div className="space-y-2">
                <Label className="text-muted-foreground">Target Class Name</Label>
                <Input 
                  className="bg-card border-border text-foreground" 
                  placeholder="e.g. Class 7"
                  value={promoteTargetClass} 
                  onChange={e => setPromoteTargetClass(e.target.value)} 
                />
              </div>
              <Button className="w-full bg-primary hover:bg-primary/90 text-black font-bold mt-4" onClick={handleBulkPromote} disabled={isPromoting}>
                {isPromoting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Layers className="w-4 h-4 mr-2" />}
                Confirm Move
              </Button>
            </CardContent>
          </Card>
        </div>
      )}


      <Dialog open={isAddStudentOpen} onOpenChange={setIsAddStudentOpen}>
        <DialogContent className="sm:max-w-3xl max-w-[calc(100vw-1.5rem)] max-h-[90vh] overflow-y-auto overflow-x-hidden">
          <DialogHeader>
            <DialogTitle>Add Students</DialogTitle>
            <DialogDescription>
              Add one student or upload a roster file.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 mb-4">
            <Button
              type="button"
              variant={addTab === 'single' ? 'default' : 'outline'}
              className="flex-1"
              onClick={() => setAddTab('single')}
            >
              Single student
            </Button>
            <Button
              type="button"
              variant={addTab === 'bulk' ? 'default' : 'outline'}
              className="flex-1"
              onClick={() => setAddTab('bulk')}
            >
              Bulk upload
            </Button>
          </div>
          {addTab === 'single' ? (
            <div className="space-y-3">
              <div className="space-y-1"><Label className="whitespace-nowrap">Class <span className="text-destructive">*</span></Label>
                <Select value={addForm.class} onValueChange={(v) => setAddForm({...addForm, class: v ?? ''})}>
                  <SelectTrigger className="bg-background border-border text-foreground w-full" aria-label="Class">
                    <SelectValue placeholder="Select class">
                      {addForm.class || 'Select class'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border text-foreground">
                    {availableClasses.map(c => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-1 flex-wrap">
                {(['basic','contact','parent','academic','medical'] as const).map(t => (
                  <Button key={t} type="button" size="sm" variant={singleTab === t ? 'default' : 'outline'} onClick={() => setSingleTab(t)} className="capitalize text-xs h-8">
                    {t === 'basic' ? 'Basic' : t === 'contact' ? 'Contact' : t === 'parent' ? 'Parent' : t === 'academic' ? 'Academic' : 'Medical'}
                  </Button>
                ))}
              </div>
              {singleTab === 'basic' && (
                <div className="[&_label]:whitespace-nowrap" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '0.75rem', minWidth: 0, width: '100%' }}>
                  <div className="space-y-1"><Label>Name <span className="text-destructive">*</span></Label>
                    <Input value={addForm.name} onChange={(e) => setAddForm({...addForm, name: e.target.value})} placeholder="Student name" />
                  </div>
                  <div className="space-y-1"><Label>Roll Number (auto)</Label>
                    <Input value={addForm.rollNumber} onChange={(e) => setAddForm({...addForm, rollNumber: e.target.value})} placeholder="Auto if empty" />
                  </div>
                  <div className="space-y-1"><Label>Registration Number <span className="text-destructive">*</span></Label>
                    <Input value={addForm.registrationNumber} onChange={(e) => setAddForm({...addForm, registrationNumber: e.target.value})} placeholder="Reg no." />
                  </div>
                  <div className="space-y-1"><Label>Section (optional)</Label>
                    <Input value={addForm.section} onChange={(e) => setAddForm({...addForm, section: e.target.value})} placeholder="e.g. A" />
                  </div>
                  <div className="space-y-1"><Label>Urdu name</Label>
                    <Input value={addForm.urduName} onChange={(e) => setAddForm({...addForm, urduName: e.target.value})} dir="rtl" />
                  </div>
                  <div className="space-y-1"><Label>Gender</Label>
                    <select className="w-full h-10 px-3 rounded-md border border-border bg-background text-foreground text-sm" value={addForm.gender} onChange={(e) => setAddForm({...addForm, gender: e.target.value})}>
                      <option value="">-</option><option>Male</option><option>Female</option><option>Other</option>
                    </select>
                  </div>
                  <div className="space-y-1"><Label>Date of birth</Label>
                    <Input type="date" value={addForm.dateOfBirth} onChange={(e) => setAddForm({...addForm, dateOfBirth: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Blood group</Label>
                    <Input value={addForm.bloodGroup} onChange={(e) => setAddForm({...addForm, bloodGroup: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Student CNIC / B-form</Label>
                    <Input value={addForm.studentCnic} onChange={(e) => setAddForm({...addForm, studentCnic: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Religion</Label>
                    <Input value={addForm.religion} onChange={(e) => setAddForm({...addForm, religion: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Nationality</Label>
                    <Input value={addForm.nationality} onChange={(e) => setAddForm({...addForm, nationality: e.target.value})} />
                  </div>
                </div>
              )}
              {singleTab === 'contact' && (
                <div className="[&_label]:whitespace-nowrap" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '0.75rem', minWidth: 0, width: '100%' }}>
                  {collegeMode && (
                    <>
                      <div className="space-y-1"><Label>Student phone</Label>
                        <Input value={addForm.studentPhone} onChange={(e) => setAddForm({...addForm, studentPhone: e.target.value})} />
                      </div>
                      <div className="space-y-1"><Label>Student email</Label>
                        <Input value={addForm.studentEmail} onChange={(e) => setAddForm({...addForm, studentEmail: e.target.value})} />
                      </div>
                    </>
                  )}
                  <div className="space-y-1" style={{ gridColumn: '1 / -1' }}><Label className="whitespace-nowrap">Address</Label>
                    <Input value={addForm.address} onChange={(e) => setAddForm({...addForm, address: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>City</Label>
                    <Input value={addForm.city} onChange={(e) => setAddForm({...addForm, city: e.target.value})} />
                  </div>
                </div>
              )}
              {singleTab === 'parent' && (
                <div className="[&_label]:whitespace-nowrap" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '0.75rem', minWidth: 0, width: '100%' }}>
                  <div className="space-y-1"><Label>Father name</Label>
                    <Input value={addForm.fatherName} onChange={(e) => setAddForm({...addForm, fatherName: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Phone <span className="text-destructive">*</span></Label>
                    <Input value={addForm.fatherPhone} onChange={(e) => setAddForm({...addForm, fatherPhone: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Father CNIC</Label>
                    <Input value={addForm.fatherCnic} onChange={(e) => setAddForm({...addForm, fatherCnic: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Father occupation</Label>
                    <Input value={addForm.fatherOccupation} onChange={(e) => setAddForm({...addForm, fatherOccupation: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Mother name</Label>
                    <Input value={addForm.motherName} onChange={(e) => setAddForm({...addForm, motherName: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Mother phone</Label>
                    <Input value={addForm.motherPhone} onChange={(e) => setAddForm({...addForm, motherPhone: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Mother CNIC</Label>
                    <Input value={addForm.motherCnic} onChange={(e) => setAddForm({...addForm, motherCnic: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Mother occupation</Label>
                    <Input value={addForm.motherOccupation} onChange={(e) => setAddForm({...addForm, motherOccupation: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Guardian name</Label>
                    <Input value={addForm.guardianName} onChange={(e) => setAddForm({...addForm, guardianName: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Guardian phone</Label>
                    <Input value={addForm.guardianPhone} onChange={(e) => setAddForm({...addForm, guardianPhone: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Guardian CNIC</Label>
                    <Input value={addForm.guardianCnic} onChange={(e) => setAddForm({...addForm, guardianCnic: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Guardian relation</Label>
                    <Input value={addForm.guardianRelation} onChange={(e) => setAddForm({...addForm, guardianRelation: e.target.value})} />
                  </div>
                  <div className="space-y-1" style={{ gridColumn: '1 / -1' }}><Label className="whitespace-nowrap">Parent email</Label>
                    <Input value={addForm.parentEmail} onChange={(e) => setAddForm({...addForm, parentEmail: e.target.value})} />
                  </div>
                </div>
              )}
              {singleTab === 'academic' && (
                <div className="[&_label]:whitespace-nowrap" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '0.75rem', minWidth: 0, width: '100%' }}>
                  <div className="space-y-1"><Label>Study group</Label>
                    <select className="w-full h-10 px-3 rounded-md border border-border bg-background text-foreground text-sm" value={addForm.studyGroup} onChange={(e) => setAddForm({...addForm, studyGroup: e.target.value})}>
                      <option value="">None</option><option>A</option><option>B</option><option>C</option>
                    </select>
                  </div>
                  <div className="space-y-1"><Label>Admission date</Label>
                    <Input type="date" value={addForm.admissionDate} onChange={(e) => setAddForm({...addForm, admissionDate: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Previous school</Label>
                    <Input value={addForm.previousSchool} onChange={(e) => setAddForm({...addForm, previousSchool: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Student type</Label>
                    <select className="w-full h-10 px-3 rounded-md border border-border bg-background text-foreground text-sm" value={addForm.studentType} onChange={(e) => setAddForm({...addForm, studentType: e.target.value})}>
                      <option value="">-</option><option>Day scholar</option><option>Hosteller</option>
                    </select>
                  </div>
                </div>
              )}
              {singleTab === 'medical' && (
                <div className="[&_label]:whitespace-nowrap" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '0.75rem', minWidth: 0, width: '100%' }}>
                  <div className="space-y-1"><Label>Emergency contact name</Label>
                    <Input value={addForm.emergencyContactName} onChange={(e) => setAddForm({...addForm, emergencyContactName: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Emergency phone</Label>
                    <Input value={addForm.emergencyContactPhone} onChange={(e) => setAddForm({...addForm, emergencyContactPhone: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Emergency relation</Label>
                    <Input value={addForm.emergencyContactRelation} onChange={(e) => setAddForm({...addForm, emergencyContactRelation: e.target.value})} />
                  </div>
                  <div className="space-y-1"><Label>Allergies</Label>
                    <Input value={addForm.allergies} onChange={(e) => setAddForm({...addForm, allergies: e.target.value})} />
                  </div>
                  <div className="space-y-1" style={{ gridColumn: '1 / -1' }}><Label className="whitespace-nowrap">Medical notes</Label>
                    <Input value={addForm.medicalNotes} onChange={(e) => setAddForm({...addForm, medicalNotes: e.target.value})} />
                  </div>
                  <div className="space-y-1" style={{ gridColumn: '1 / -1' }}><Label className="whitespace-nowrap">Student Photo</Label>
                    <div className="flex items-center gap-3">
                      {addForm.photoUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={addForm.photoUrl} alt="student" style={{ height: 56, width: 56, objectFit: 'cover', borderRadius: 6, border: '1px solid #cbd5e1' }} />
                      )}
                      <input type="file" accept="image/*" onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        const url = await uploadStudentPhoto(file)
                        if (url) setAddForm(prev => ({ ...prev, photoUrl: url }))
                        e.target.value = ''
                      }} />
                    </div>
                  </div>
                </div>
              )}
              <DialogFooter>
                <Button onClick={handleAddStudent} disabled={isAddingStudent || !addForm.class.trim() || !addForm.name.trim()}>
                  {isAddingStudent ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Users className="w-4 h-4 mr-2" />}
                  Add
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Class (optional, uses file&apos;s Class column if empty)</Label>
                <Select value={selectedClass || 'auto'} onValueChange={(v) => setSelectedClass(v === 'auto' ? '' : (v ?? ''))}>
                  <SelectTrigger className="bg-background border-border text-foreground" aria-label="Class for upload">
                    <SelectValue placeholder="Auto from file">
                      {selectedClass === '' ? 'Auto from file' : selectedClass === 'auto' ? 'Auto from file' : selectedClass}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border text-foreground">
                    <SelectItem value="auto">Auto from file</SelectItem>
                    {availableClasses.map(c => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold whitespace-nowrap h-10 flex"
                >
                  {isUploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <UploadCloud className="w-4 h-4 mr-2" />}
                  Upload File
                </Button>
                <DownloadTemplateModal
                  actionType="roster"
                  classes={availableClasses.map(name => ({ id: name, name }))}
                  selectedClassName={selectedClass.trim() || (filterClass !== 'all' ? filterClass : undefined)}
                  variant="outline"
                  buttonText="Template"
                />
              </div>
              <p className="text-xs text-muted-foreground">Accepts .xlsx, .xls, .csv</p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Export PDF dialog */}
      <Dialog open={isExportOpen} onOpenChange={setIsExportOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Export Student Roster to PDF</DialogTitle>
            <DialogDescription>Choose fields, mode, and which students to include.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase text-muted-foreground">Mode</Label>
              <div className="flex gap-2">
                <button type="button" ref={(el) => { if (el) el.onclick = () => { setExportMode('combined'); setExportPreset('basic'); setExportFields([...basicExportKeysList]) } }} className={`px-3 py-1.5 rounded text-sm ${exportMode === 'combined' ? 'bg-primary text-primary-foreground' : 'border border-border bg-background text-foreground'}`}>Combined (table)</button>
                <button type="button" ref={(el) => { if (el) el.onclick = () => { setExportMode('detailed'); setExportPreset('all'); setExportFields(exportFieldsList.map(f => f.key)) } }} className={`px-3 py-1.5 rounded text-sm ${exportMode === 'detailed' ? 'bg-primary text-primary-foreground' : 'border border-border bg-background text-foreground'}`}>One per page (detailed)</button>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase text-muted-foreground">Fields</Label>
              <div className="flex gap-2 mb-2">
                {exportMode === 'combined' ? (
                  <button type="button" ref={(el) => { if (el) el.onclick = () => { setExportPreset('basic'); setExportFields([...basicExportKeysList]) } }} className={`px-3 py-1.5 rounded text-sm ${exportPreset === 'basic' ? 'bg-primary text-primary-foreground' : 'border border-border bg-background text-foreground'}`}>Basic</button>
                ) : (
                  <button type="button" ref={(el) => { if (el) el.onclick = () => { setExportPreset('all'); setExportFields(exportFieldsList.map(f => f.key)) } }} className={`px-3 py-1.5 rounded text-sm ${exportPreset === 'all' ? 'bg-primary text-primary-foreground' : 'border border-border bg-background text-foreground'}`}>All details</button>
                )}
                <button type="button" ref={(el) => { if (el) el.onclick = () => setExportPreset('custom') }} className={`px-3 py-1.5 rounded text-sm ${exportPreset === 'custom' ? 'bg-primary text-primary-foreground' : 'border border-border bg-background text-foreground'}`}>Custom</button>
              </div>
              {exportPreset === 'custom' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 max-h-48 overflow-y-auto border border-border rounded p-2">
                  {exportFieldsList.map(f => (
                    <label key={f.key} className="flex items-center gap-1 text-xs cursor-pointer">
                      <input type="checkbox" checked={exportFields.includes(f.key)} onChange={(e) => {
                        setExportFields(prev => e.target.checked ? [...prev, f.key] : prev.filter(k => k !== f.key))
                      }} />
                      {f.label}
                    </label>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="export-include-empty" checked={exportIncludeEmpty} onChange={(e) => setExportIncludeEmpty(e.target.checked)} />
              <Label htmlFor="export-include-empty" className="text-xs cursor-pointer">Include empty fields (detailed mode)</Label>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase text-muted-foreground">Classes (leave empty for all)</Label>
              <div className="flex flex-wrap gap-1">
                {availableClasses.map(c => (
                  <label key={c} className="flex items-center gap-1 text-xs cursor-pointer border border-border rounded px-2 py-1">
                    <input type="checkbox" checked={exportClasses.includes(c)} onChange={(e) => {
                      setExportClasses(prev => e.target.checked ? [...prev, c] : prev.filter(x => x !== c))
                    }} />
                    {c}
                  </label>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Section (optional)</Label>
                <Input value={exportSection} onChange={(e) => setExportSection(e.target.value)} placeholder="e.g. A" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Roll numbers (comma, optional)</Label>
                <Input value={exportRolls} onChange={(e) => setExportRolls(e.target.value)} placeholder="1,2,3" />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Single student (optional)</Label>
              <select className="w-full h-10 px-3 rounded-md border border-border bg-background text-foreground text-sm" value={exportStudentId} onChange={(e) => setExportStudentId(e.target.value)}>
                <option value="">All (by filters above)</option>
                {initialStudents.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.class?.name})</option>
                ))}
              </select>
            </div>
          </div>
          <DialogFooter>
            <button type="button" ref={(el) => { if (el) el.onclick = (e) => { e.preventDefault(); handleExportPDF() } }} disabled={isExporting} className="px-3 py-2 bg-blue-600 text-white rounded">
              {isExporting ? 'Loading...' : 'Generate PDF'}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Student details modal */}
      {viewingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in">
          <Card className="w-full max-w-3xl bg-card border-border shadow-2xl max-h-[90vh] overflow-y-auto overflow-x-hidden">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
              <CardTitle className="text-foreground text-lg">{viewingStudent.name}</CardTitle>
              <Button variant="ghost" size="icon" onClick={() => setViewingStudent(null)} className="h-8 w-8 text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="flex gap-2 mb-4">
                <Button type="button" size="sm" variant={detailsView === 'basic' ? 'default' : 'outline'} onClick={() => setDetailsView('basic')}>Basic</Button>
                <Button type="button" size="sm" variant={detailsView === 'all' ? 'default' : 'outline'} onClick={() => setDetailsView('all')}>Detail</Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 [&>*]:min-w-0 text-sm">
                {([
                  ['Registration No.', viewingStudent.registrationNumber],
                  ['Roll No.', viewingStudent.rollNumber],
                  ['Class', viewingStudent.class?.name],
                  ['Section', viewingStudent.section],
                  ['Urdu Name', viewingStudent.urduName],
                  ['Gender', viewingStudent.gender],
                  ['Date of Birth', viewingStudent.dateOfBirth ? new Date(viewingStudent.dateOfBirth).toLocaleDateString() : null],
                  ['Blood Group', viewingStudent.bloodGroup],
                  ['Student CNIC / B-form', viewingStudent.studentCnic],
                  ['Religion', viewingStudent.religion],
                  ['Nationality', viewingStudent.nationality],
                  ...(collegeMode ? ([['Student Phone', viewingStudent.studentPhone], ['Student Email', viewingStudent.studentEmail]] as any) : []),
                  ['Address', viewingStudent.address],
                  ['City', viewingStudent.city],
                  ['Father Name', viewingStudent.fatherName],
                  ['Father Phone', viewingStudent.fatherPhone],
                  ['Father CNIC', viewingStudent.fatherCnic],
                  ['Father Occupation', viewingStudent.fatherOccupation],
                  ['Mother Name', viewingStudent.motherName],
                  ['Mother Phone', viewingStudent.motherPhone],
                  ['Mother CNIC', viewingStudent.motherCnic],
                  ['Mother Occupation', viewingStudent.motherOccupation],
                  ['Guardian Name', viewingStudent.guardianName],
                  ['Guardian Phone', viewingStudent.guardianPhone],
                  ['Guardian CNIC', viewingStudent.guardianCnic],
                  ['Guardian Relation', viewingStudent.guardianRelation],
                  ['Parent Email', viewingStudent.parentEmail],
                  ['Study Group', viewingStudent.studyGroup],
                  ['Admission Date', viewingStudent.admissionDate ? new Date(viewingStudent.admissionDate).toLocaleDateString() : null],
                  ['Previous School', viewingStudent.previousSchool],
                  ['Student Type', viewingStudent.studentType],
                  ['Emergency Contact', viewingStudent.emergencyContactName],
                  ['Emergency Phone', viewingStudent.emergencyContactPhone],
                  ['Emergency Relation', viewingStudent.emergencyContactRelation],
                  ['Allergies', viewingStudent.allergies],
                  ['Medical Notes', viewingStudent.medicalNotes],
                ] as [string, any][]).filter(([label]) => detailsView === 'all' || ['Registration No.', 'Roll No.', 'Class', 'Section', 'Urdu Name', 'Gender', 'Student Phone', 'Father Name', 'Father Phone', 'Mother Name', 'Mother Phone', 'Address', 'City', 'Remarks'].includes(label)).map(([label, value]) => (
                  <div key={label} className="space-y-0.5">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{label}</div>
                    <div className="text-foreground break-words">{value || '-'}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Hidden export report for client-side PDF capture */}
      {exportReportStudents && (
        <div
          ref={exportReportRef}
          style={{ position: 'fixed', left: '-10000px', top: 0, width: 900, background: '#ffffff', padding: 24, fontFamily: 'Inter, sans-serif' }}
        >
          {exportMode === 'combined' && (
            <div id="roster-export-header" style={{ display: 'flex', alignItems: 'center', gap: 16, borderBottom: '2px solid #1e293b', paddingBottom: 12, marginBottom: 16, paddingLeft: 16, paddingRight: 16 }}>
              {school?.logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={school.logoUrl} alt="logo" crossOrigin="anonymous" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} style={{ height: 64, width: 64, objectFit: 'contain', borderRadius: '50%', border: '2px solid #cbd5e1', flexShrink: 0 }} />
              )}
              <div style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>{school?.name || 'SCHOOL'}</div>
                <div style={{ fontSize: 12, color: '#475569', textTransform: 'uppercase', letterSpacing: 3, marginTop: 2, fontWeight: 600 }}>Student Roster</div>
              </div>
              {school?.logoUrl && <div style={{ width: 64, flexShrink: 0 }} />}
            </div>
          )}

          {exportMode === 'combined' ? (
            <div id="roster-export-combined">
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10 }}>
                <thead>
                  <tr>
                    {exportReportFields.map(k => (
                      <th key={k} style={{ border: '1px solid #cbd5e1', padding: '4px 6px', background: '#e2e8f0', fontWeight: 700, textTransform: 'uppercase', textAlign: 'left' }}>
                        {EXPORT_FIELDS.find(f => f.key === k)?.label || k}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {exportReportStudents.map(s => (
                    <tr key={s.id}>
                      {exportReportFields.map(k => (
                        <td key={k} style={{ border: '1px solid #cbd5e1', padding: '4px 6px' }}>
                          {(() => {
                            const v = (s as any)[k]
                            if (v == null) return '-'
                            if (k === 'dateOfBirth' || k === 'admissionDate') {
                              try { return new Date(v).toLocaleDateString() } catch { return String(v) }
                            }
                            if (k === 'class') return (s as any).class?.name || String(v)
                            return String(v)
                          })()}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            exportReportStudents.map((s, idx) => {
              const valOf = (k: string) => {
                const v = (s as any)[k]
                if (v == null || v === '') return null
                if (k === 'dateOfBirth' || k === 'admissionDate') {
                  try { return new Date(v).toLocaleDateString() } catch { return String(v) }
                }
                if (k === 'class') return (s as any).class?.name || String(v)
                return String(v)
              }
              const isLong = (k: string) => LONG_EXPORT_FIELDS.has(k)
              return (
              <div
                key={s.id}
                id={`roster-card-${idx}`}
                style={{ border: '1px solid #94a3b8', borderRadius: 6, padding: 16, marginBottom: 16, background: '#ffffff' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, paddingBottom: 10, borderBottom: '2px solid #1e293b', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                    {school?.logoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={school.logoUrl} alt="logo" crossOrigin="anonymous" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} style={{ height: 44, width: 44, objectFit: 'contain', borderRadius: '50%', border: '1px solid #cbd5e1', flexShrink: 0 }} />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>{school?.name || 'SCHOOL'}</div>
                      <div style={{ fontSize: 9, color: '#475569', textTransform: 'uppercase', letterSpacing: 2, marginTop: 2, fontWeight: 600 }}>{admissionFormMode ? 'Admission Form' : 'Student Details Form'}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'right' }}>
                    {admissionFormMode ? (
                      <>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: 9, color: '#475569', textTransform: 'uppercase', letterSpacing: 1.2, fontWeight: 700, marginBottom: 2 }}>Student Name</div>
                          <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', lineHeight: 1.1, borderBottom: '1px solid #94a3b8', minWidth: 160, paddingBottom: 2, marginLeft: 'auto' }}>&nbsp;</div>
                        </div>
                        <div style={{ height: 72, width: 60, border: '1px dashed #94a3b8', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, color: '#64748b', textAlign: 'center', padding: 4, lineHeight: 1.1, flexShrink: 0 }}>add passport size image here</div>
                      </>
                    ) : (
                      <>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>{s.name}</div>
                          <div style={{ fontSize: 11, color: '#475569', fontWeight: 600, marginTop: 3 }}>
                            {[(s as any).class?.name ? `Class ${(s as any).class?.name}` : null, (s as any).section ? `Section ${(s as any).section}` : null, (s as any).rollNumber ? `Roll No. ${(s as any).rollNumber}` : null].filter(Boolean).join('   |   ')}
                          </div>
                        </div>
                        {s.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={s.photoUrl} alt="student" crossOrigin="anonymous" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} style={{ height: 72, width: 60, objectFit: 'cover', borderRadius: 6, border: '1px solid #cbd5e1', flexShrink: 0 }} />
                        ) : (
                          <div style={{ height: 72, width: 60, border: '1px dashed #94a3b8', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, color: '#64748b', textAlign: 'center', padding: 4, lineHeight: 1.1, flexShrink: 0 }}>add passport size image here</div>
                        )}
                      </>
                    )}
                  </div>
                </div>
                {(collegeMode ? EXPORT_SECTIONS : EXPORT_SECTIONS.map(s => ({ ...s, keys: s.keys.filter(k => k !== 'studentPhone' && k !== 'studentEmail') })).filter(s => s.keys.length)).map(section => {
                  const fields = section.keys
                    .filter(k => exportReportFields.includes(k) && k !== 'name')
                    .map(k => ({ k, v: valOf(k) }))
                    .filter(f => exportIncludeEmpty || f.v != null)
                  const isOther = section.title === 'Other'
                  if (fields.length === 0 && !isOther) return null
                  if (isOther && !exportIncludeEmpty && fields.length === 0 && !exportReportFields.some(k => section.keys.includes(k))) return null
                  // build rows: pair short fields, long fields on own row
                  const rows: { k: string; v: string | null }[][] = []
                  let i = 0
                  while (i < fields.length) {
                    if (isLong(fields[i].k)) { rows.push([fields[i]]); i++; continue }
                    if (i + 1 < fields.length && !isLong(fields[i + 1].k)) { rows.push([fields[i], fields[i + 1]]); i += 2; continue }
                    rows.push([fields[i]]); i++
                  }
                  return (
                    <div key={section.title} style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#ffffff', background: '#374151', padding: '6px 10px', textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 0 }}>{section.title.toUpperCase()}</div>
                      <div style={{ border: '1px solid #94a3b8', borderTop: 'none' }}>
                          {rows.map((row, ri) => {
                            const cols = row.length === 2 ? '150px 1fr 150px 1fr' : '150px 1fr'
                            return (
                              <div key={ri} style={{ display: 'grid', gridTemplateColumns: cols, borderBottom: ri < rows.length - 1 ? '1px solid #cbd5e1' : 'none' }}>
                                {row.map(({ k, v }, ci) => {
                                  const label = EXPORT_FIELDS.find(f => f.key === k)?.label || k
                                  const isEmpty = v == null
                                  const display = admissionFormMode ? '' : (isEmpty ? '[ - ]' : v)
                                  return (
                                    <Fragment key={k}>
                                      <div style={{ padding: '6px 10px', background: '#f1f5f9', fontWeight: 700, fontSize: 10, color: '#1e293b', textTransform: 'uppercase', borderRight: '1px solid #cbd5e1', display: 'flex', alignItems: 'center' }}>{label}</div>
                                      <div style={{ padding: '6px 10px', fontSize: 12, color: isEmpty ? '#94a3b8' : '#0f172a', fontStyle: isEmpty ? 'italic' : 'normal', borderRight: (row.length === 2 && ci === 0) ? '1px solid #cbd5e1' : 'none', borderBottom: admissionFormMode ? '1px solid #94a3b8' : 'none', minHeight: 22 }}>{display || '\u00A0'}</div>
                                    </Fragment>
                                  )
                                })}
                              </div>
                            )
                          })}
                        </div>
                    </div>
                  )
                })}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18, paddingTop: 12, borderTop: '1px solid #cbd5e1', gap: 12 }}>
                  {['Parent/Guardian Signature', 'Class Teacher Signature', 'Principal / Head Office Stamp'].map(label => (
                    <div key={label} style={{ flex: 1 }}>
                      <div style={{ fontSize: 9, color: '#475569', fontWeight: 600, marginBottom: 4, textTransform: 'uppercase' }}>{label}:</div>
                      <div style={{ borderBottom: '1px solid #1e293b', height: 26 }}></div>
                    </div>
                  ))}
                </div>
              </div>
              )
            })
          )}
        </div>
      )}

      {/* Bulk Roll Number Edit Modal */}
      <Dialog open={isBulkRollOpen} onOpenChange={setIsBulkRollOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Bulk Edit Roll Numbers — {filterClass}</DialogTitle>
            <DialogDescription>
              Update roll numbers for all students in this class. Changes are saved together when you click Save.
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-y-auto flex-1 space-y-2 py-2 pr-1">
            {bulkRollEntries.length === 0 ? (
              <p className="text-muted-foreground text-sm">No students in this class.</p>
            ) : (
              bulkRollEntries.map((entry, idx) => (
                <div key={entry.id} className="flex items-center gap-3 border border-border rounded-lg px-3 py-2">
                  <span className="text-xs text-muted-foreground w-6">{idx + 1}</span>
                  <span className="flex-1 text-sm font-medium text-foreground truncate">{entry.name}</span>
                  <Input
                    value={entry.rollNumber}
                    onChange={(e) => {
                      const next = [...bulkRollEntries]
                      next[idx] = { ...next[idx], rollNumber: e.target.value }
                      setBulkRollEntries(next)
                    }}
                    className="w-24 bg-background border-border text-foreground"
                    placeholder="Roll No"
                  />
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsBulkRollOpen(false)} disabled={isSavingBulkRolls}>
              Cancel
            </Button>
            <Button onClick={handleSaveBulkRolls} disabled={isSavingBulkRolls || bulkRollEntries.length === 0}>
              {isSavingBulkRolls ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Save All
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  )
}
