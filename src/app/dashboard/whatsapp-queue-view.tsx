import prisma from '@/lib/prisma'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { MessageSquare, Clock, CheckCircle2, XCircle, MessageSquareCode, BellRing } from 'lucide-react'
import { WhatsAppQueueDeleteButton } from './whatsapp-queue-delete-button'
import { WhatsAppQueueClearButton } from './whatsapp-queue-clear-button'
import { WhatsAppQueueEditButton } from './whatsapp-queue-edit-button'
import { WhatsAppConnector } from './whatsapp-connector'
import { WhatsAppBatchFallbackButton, WhatsAppItemFallbackButton } from './whatsapp-fallback-buttons'

export async function WhatsAppQueueView({
  accountId,
  accountName,
  isAdmin = false
}: {
  accountId?: string
  accountName?: string
  isAdmin?: boolean
} = {}) {
  const queue = await prisma.whatsAppQueue.findMany({
    where: (isAdmin || !accountId) ? undefined : {
      OR: [
        { accountId: accountId },
        { accountId: null }
      ]
    },
    orderBy: { createdAt: 'desc' },
    take: 100, // Show latest 100
    include: { student: true }
  })

  return (
    <div className="w-full animate-in fade-in slide-in-from-bottom-8 duration-700">
      <WhatsAppConnector accountId={accountId} accountName={accountName} />
      <Card className="w-full bg-card border-border shadow-2xl backdrop-blur-2xl overflow-hidden rounded-3xl relative">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-green-500 via-emerald-400 to-teal-400" />
        
        <CardHeader className="pb-4 pt-8 px-8 flex flex-row items-start justify-between">
          <div>
            <CardTitle className="flex items-center gap-3 text-2xl font-black tracking-tight text-foreground">
              <div className="p-2 bg-green-500/10 rounded-lg border border-green-500/20">
                <MessageSquare className="w-6 h-6 text-green-400 drop-shadow-[0_0_8px_rgba(74,222,128,0.5)]"/> 
              </div>
              WhatsApp Message Queue
            </CardTitle>
            <CardDescription className="text-muted-foreground text-sm mt-2">
              {isAdmin 
                ? 'Viewing all queued WhatsApp messages across the school.' 
                : `Viewing WhatsApp messages queued for your account (${accountName || 'Current Session'}).`}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Link 
              href="/dashboard/uploads?tab=alerts"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-rose-500/30 text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 transition-colors shadow-sm"
              title="Send custom parent notice for misbehavior, incomplete work, uniform, etc."
            >
              <BellRing className="w-3.5 h-3.5" />
              Send Parent Notice
            </Link>
            <Link 
              href="/dashboard/templates"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-primary/30 text-primary bg-primary/10 hover:bg-primary/20 transition-colors shadow-sm"
              title="Customize WhatsApp message templates for test marks and copy checks"
            >
              <MessageSquareCode className="w-3.5 h-3.5" />
              Edit Templates
            </Link>
            {queue.length > 0 && <WhatsAppBatchFallbackButton />}
            {queue.length > 0 && <WhatsAppQueueClearButton />}
          </div>
        </CardHeader>
        <CardContent className="px-8 pb-8">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-background/40">
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-muted-foreground font-bold">Status</TableHead>
                  <TableHead className="text-muted-foreground">Student</TableHead>
                  <TableHead className="text-muted-foreground">Phone</TableHead>
                  <TableHead className="text-muted-foreground w-1/2">Message</TableHead>
                  <TableHead className="text-muted-foreground text-right">Queued At</TableHead>
                  <TableHead className="text-muted-foreground text-right w-[90px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {queue.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No messages in the queue yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  queue.map((msg) => (
                    <TableRow key={msg.id} className="border-border hover:bg-accent/30 transition-colors">
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <div>
                            {msg.status === 'PENDING' && <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20"><Clock className="w-3 h-3 mr-1"/> Pending</Badge>}
                            {msg.status === 'SENT' && <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20"><CheckCircle2 className="w-3 h-3 mr-1"/> Sent</Badge>}
                            {msg.status === 'FAILED' && <Badge variant="outline" className="bg-red-500/10 text-red-500 border-red-500/20"><XCircle className="w-3 h-3 mr-1"/> Failed</Badge>}
                          </div>
                          {msg.fallbackStatus && (
                            <span className={`text-[10px] font-medium ${msg.fallbackStatus === 'SENT' ? 'text-emerald-400' : 'text-amber-400'}`} title={msg.fallbackError || ''}>
                              {msg.fallbackChannel || 'Fallback'}: {msg.fallbackStatus}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium text-foreground">{msg.student?.name || '-'}</TableCell>
                      <TableCell className="text-muted-foreground font-mono text-xs">{msg.phone}</TableCell>
                      <TableCell className="text-muted-foreground text-xs whitespace-pre-wrap">{msg.message}</TableCell>
                      <TableCell className="text-right text-muted-foreground text-xs">
                        {new Date(msg.createdAt).toLocaleString('en-GB')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end items-center">
                          {msg.status !== 'SENT' && <WhatsAppItemFallbackButton id={msg.id} />}
                          <WhatsAppQueueEditButton id={msg.id} currentMessage={msg.message} currentPhone={msg.phone} disabled={msg.status === 'SENT'} />
                          <WhatsAppQueueDeleteButton id={msg.id} />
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
    </div>
  )
}
