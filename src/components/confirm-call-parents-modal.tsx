'use client'

import React from 'react'
import { Users, Check, X, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ConfirmCallParentsModalProps {
  isOpen: boolean
  onConfirm: () => void
  onCancel: () => void
  title?: string
  description?: string
  urduPrompt?: string
}

export function ConfirmCallParentsModal({
  isOpen,
  onConfirm,
  onCancel,
  title = "Are you sure? (کیا آپ کو یقین ہے؟)",
  description = "Are you sure you want to ask parents to come to school and meet you? This will include an in-person meeting instruction in the message sent to parents.",
  urduPrompt = "کیا آپ واقعی والدین کو سکول بلا کر ملاقات کرنے کا میسج بھیجنا چاہتے ہیں؟ اس میسج میں والدین کو سکول آ کر استاد سے ملاقات کرنے کی باقاعدہ ہدایت شامل ہو گی۔"
}: ConfirmCallParentsModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-md bg-card border border-rose-500/30 rounded-3xl p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start gap-3.5">
          <div className="p-3 bg-rose-500/15 rounded-2xl border border-rose-500/30 text-rose-500 shrink-0 mt-0.5">
            <Users className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-foreground">
              {title}
            </h3>
            <p className="text-xs text-rose-500 font-semibold flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 inline" />
              <span>Crucial Confirmation: In-Person School Meeting</span>
            </p>
          </div>
        </div>

        <div className="p-4 bg-muted/60 rounded-2xl border border-border text-xs text-muted-foreground space-y-2.5 leading-relaxed">
          <p className="text-foreground font-medium">
            {description}
          </p>
          <div className="pt-2 border-t border-border/60">
            <p className="text-right font-urdu text-sm text-foreground leading-relaxed" dir="rtl">
              {urduPrompt}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="rounded-xl h-10 px-4 text-xs font-semibold"
          >
            <X className="w-3.5 h-3.5 mr-1.5" />
            No, Cancel (نہیں، کینسل کریں)
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            className="rounded-xl h-10 px-4 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-600/20"
          >
            <Check className="w-3.5 h-3.5 mr-1.5" />
            Yes, Call Parents (ہاں، والدین کو بلائیں)
          </Button>
        </div>
      </div>
    </div>
  )
}
