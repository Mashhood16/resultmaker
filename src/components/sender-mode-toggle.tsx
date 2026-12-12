'use client'

import { User, Building2 } from 'lucide-react'

export type SenderMode = 'personal' | 'school'

interface SenderModeToggleProps {
  isSchoolAdmin?: boolean
  senderMode: SenderMode
  onChange: (mode: SenderMode) => void
  personalName: string
  schoolName: string
}

/**
 * Allows a School Admin (who also teaches classes) to choose whether WhatsApp messages
 * are signed off with their personal name or the school's name.
 * For regular teachers, renders a read-only badge showing their own name.
 */
export function SenderModeToggle({
  isSchoolAdmin = false,
  senderMode,
  onChange,
  personalName,
  schoolName,
}: SenderModeToggleProps) {
  if (!isSchoolAdmin) {
    return (
      <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-border bg-muted/30 text-xs">
        <span className="text-muted-foreground flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-primary" />
          WhatsApp Sign-off Name:
        </span>
        <span className="font-bold text-foreground">{personalName}</span>
      </div>
    )
  }

  return (
    <div className="p-3 rounded-xl border border-border bg-muted/30 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-foreground">
          WhatsApp Sign-off Name
        </span>
        <span className="text-[11px] text-muted-foreground">Admin / Teacher Option</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onChange('personal')}
          className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-all ${
            senderMode === 'personal'
              ? 'border-primary bg-primary/15 text-primary shadow-sm'
              : 'border-border bg-background text-muted-foreground hover:text-foreground'
          }`}
        >
          <User className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{personalName}</span>
        </button>
        <button
          type="button"
          onClick={() => onChange('school')}
          className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-all ${
            senderMode === 'school'
              ? 'border-primary bg-primary/15 text-primary shadow-sm'
              : 'border-border bg-background text-muted-foreground hover:text-foreground'
          }`}
        >
          <Building2 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{schoolName}</span>
        </button>
      </div>
      <input type="hidden" name="senderMode" value={senderMode} />
    </div>
  )
}
