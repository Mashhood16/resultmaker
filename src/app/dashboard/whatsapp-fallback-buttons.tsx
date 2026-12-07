'use client'

import { useTransition } from 'react'
import { MailCheck, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { triggerBatchFallbackAction, triggerItemFallbackAction } from './queue-actions'

export function WhatsAppBatchFallbackButton() {
  const [isPending, startTransition] = useTransition()

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          const res = await triggerBatchFallbackAction()
          if ('error' in res) {
            toast.error(res.error)
            return
          }
          if (res.total === 0) {
            toast.info('No failed or stale pending messages need fallback.')
          } else {
            toast.success(`Fallback processed: ${res.sent} sent, ${res.failed} failed.`)
          }
        })
      }}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-amber-500/30 text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 disabled:opacity-50 transition-colors shadow-sm"
      title="Send SMS or Email fallback for failed or stale WhatsApp messages"
    >
      {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MailCheck className="w-3.5 h-3.5" />}
      Email/SMS Fallback
    </button>
  )
}

export function WhatsAppItemFallbackButton({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition()

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          const res = await triggerItemFallbackAction(id)
          if (res.success) {
            toast.success(`Delivered via ${res.channel} fallback.`)
          } else {
            toast.error(res.error || 'Fallback delivery failed.')
          }
        })
      }}
      className="p-1.5 rounded-md text-amber-400 hover:bg-amber-500/10 disabled:opacity-50 transition-colors"
      title="Send via SMS/Email fallback now"
    >
      {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MailCheck className="w-3.5 h-3.5" />}
    </button>
  )
}
