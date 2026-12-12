// Shared field definitions for roster PDF export.
export type ExportField = { key: string; label: string }

export const EXPORT_FIELDS: ExportField[] = [
  { key: 'registrationNumber', label: 'Registration No.' },
  { key: 'rollNumber', label: 'Roll No.' },
  { key: 'name', label: 'Name' },
  { key: 'urduName', label: 'Urdu Name' },
  { key: 'class', label: 'Class' },
  { key: 'section', label: 'Section' },
  { key: 'studyGroup', label: 'Study Group' },
  { key: 'gender', label: 'Gender' },
  { key: 'dateOfBirth', label: 'Date of Birth' },
  { key: 'bloodGroup', label: 'Blood Group' },
  { key: 'studentCnic', label: 'Student CNIC / B-form' },
  { key: 'religion', label: 'Religion' },
  { key: 'nationality', label: 'Nationality' },
  { key: 'studentPhone', label: 'Student Phone' },
  { key: 'studentEmail', label: 'Student Email' },
  { key: 'address', label: 'Address' },
  { key: 'city', label: 'City' },
  { key: 'fatherName', label: "Father's Name" },
  { key: 'fatherPhone', label: "Father's Phone" },
  { key: 'fatherCnic', label: "Father's CNIC" },
  { key: 'fatherOccupation', label: "Father's Occupation" },
  { key: 'motherName', label: "Mother's Name" },
  { key: 'motherPhone', label: "Mother's Phone" },
  { key: 'motherCnic', label: "Mother's CNIC" },
  { key: 'motherOccupation', label: "Mother's Occupation" },
  { key: 'guardianName', label: 'Guardian Name' },
  { key: 'guardianPhone', label: 'Guardian Phone' },
  { key: 'guardianCnic', label: 'Guardian CNIC' },
  { key: 'guardianRelation', label: 'Guardian Relation' },
  { key: 'parentEmail', label: 'Parent Email' },
  { key: 'admissionDate', label: 'Admission Date' },
  { key: 'previousSchool', label: 'Previous School' },
  { key: 'studentType', label: 'Student Type' },
  { key: 'emergencyContactName', label: 'Emergency Contact' },
  { key: 'emergencyContactPhone', label: 'Emergency Phone' },
  { key: 'emergencyContactRelation', label: 'Emergency Relation' },
  { key: 'allergies', label: 'Allergies' },
  { key: 'medicalNotes', label: 'Medical Notes' },
  { key: 'photoUrl', label: 'Photo URL' },
  { key: 'remarks', label: 'Remarks' },
]

export const BASIC_EXPORT_KEYS = [
  'registrationNumber', 'rollNumber', 'name', 'urduName', 'class', 'section',
  'studentPhone', 'fatherName', 'fatherPhone', 'address', 'city', 'remarks',
]

export function fieldLabel(key: string): string {
  return EXPORT_FIELDS.find(f => f.key === key)?.label || key
}

export const EXPORT_SECTIONS: { title: string; keys: string[] }[] = [
  { title: 'Basic Information', keys: ['registrationNumber', 'rollNumber', 'name', 'urduName', 'class', 'section', 'studyGroup', 'gender', 'dateOfBirth', 'bloodGroup', 'studentCnic', 'religion', 'nationality'] },
  { title: 'Contact', keys: ['studentPhone', 'studentEmail', 'address', 'city'] },
  { title: 'Father & Mother', keys: ['fatherName', 'fatherPhone', 'fatherCnic', 'fatherOccupation', 'motherName', 'motherPhone', 'motherCnic', 'motherOccupation'] },
  { title: 'Guardian', keys: ['guardianName', 'guardianPhone', 'guardianCnic', 'guardianRelation', 'parentEmail'] },
  { title: 'Academic', keys: ['admissionDate', 'previousSchool', 'studentType'] },
  { title: 'Emergency & Medical', keys: ['emergencyContactName', 'emergencyContactPhone', 'emergencyContactRelation', 'allergies', 'medicalNotes'] },
  { title: 'Other', keys: ['photoUrl', 'remarks'] },
]

export const LONG_EXPORT_FIELDS = new Set(['address', 'studentEmail', 'parentEmail', 'previousSchool', 'allergies', 'medicalNotes', 'photoUrl', 'remarks', 'fatherOccupation', 'motherOccupation'])

export function fieldValue(student: any, key: string): string {
  const v = student[key]
  if (v == null) return '-'
  if (key === 'dateOfBirth' || key === 'admissionDate') {
    try { return new Date(v).toLocaleDateString() } catch { return String(v) }
  }
  if (key === 'class') return student.class?.name || student.className || String(v)
  return String(v)
}