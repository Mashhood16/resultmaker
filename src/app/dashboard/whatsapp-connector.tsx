'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Loader2, QrCode, Smartphone, LogOut, CheckCircle2, UserCheck, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

export function WhatsAppConnector({ 
  accountId = 'default',
  accountName = 'My Account'
}: { 
  accountId?: string
  accountName?: string 
}) {
  const [status, setStatus] = useState<string>('connecting')
  const [qrCode, setQrCode] = useState<string | null>(null)
  const [phoneNumber, setPhoneNumber] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const apiUrl = process.env.NEXT_PUBLIC_WHATSAPP_API_URL

  const fetchStatus = async () => {
    if (!apiUrl) {
      setStatus('missing_config')
      setIsLoading(false)
      return
    }
    try {
      const res = await fetch(`${apiUrl}/api/status?accountId=${encodeURIComponent(accountId)}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setStatus(data.status || 'connecting')
      setQrCode(data.qr || null)
      setPhoneNumber(data.phoneNumber || null)
    } catch (err) {
      console.error('Failed to fetch WhatsApp status:', err)
      setStatus('error')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchStatus()
    const interval = setInterval(fetchStatus, 3000)
    return () => clearInterval(interval)
  }, [accountId])

  const handleResetSession = async () => {
    if (!apiUrl) return
    try {
      setIsLoading(true)
      setStatus('connecting')
      setQrCode(null)
      setPhoneNumber(null)
      await fetch(`${apiUrl}/api/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId })
      })
      toast.info('Resetting session and requesting a fresh QR code...')
      await fetchStatus()
    } catch (err) {
      toast.error('Failed to reset WhatsApp session')
      setStatus('error')
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      setIsLoading(true)
      await fetch(`${apiUrl}/api/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId })
      })
      toast.success('Logged out successfully')
      setStatus('connecting')
      setQrCode(null)
      setPhoneNumber(null)
    } catch (err) {
      toast.error('Failed to log out')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full bg-card border-border shadow-2xl backdrop-blur-2xl overflow-hidden rounded-3xl relative mb-8">
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 via-green-400 to-teal-400" />
      <CardHeader className="pb-4 pt-8 px-8 flex flex-row items-start justify-between">
        <div>
          <CardTitle className="flex items-center gap-3 text-2xl font-black tracking-tight text-foreground">
            <div className="p-2 bg-green-500/10 rounded-lg border border-green-500/20">
              <Smartphone className="w-6 h-6 text-green-400" />
            </div>
            WhatsApp Connection
          </CardTitle>
          <CardDescription className="text-muted-foreground text-sm mt-2">
            Link your personal WhatsApp account. Messages queued by you will be sent directly from your WhatsApp number.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2 bg-accent/40 border border-border px-3 py-1.5 rounded-full text-xs text-muted-foreground">
          <UserCheck className="w-4 h-4 text-primary" />
          <span>Session: <strong className="text-foreground">{accountName}</strong></span>
        </div>
      </CardHeader>
      
      <CardContent className="px-8 pb-8 flex flex-col items-center justify-center min-h-[250px]">
        {(status === 'connecting' || (status === 'qr' && !qrCode)) && (
          <div className="flex flex-col items-center text-muted-foreground text-center">
            <Loader2 className="w-12 h-12 animate-spin mb-4 text-green-500" />
            <p className="font-medium text-foreground">
              Connecting {accountName}&apos;s WhatsApp session...
            </p>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
              Generating QR code. If Render was sleeping, this can take 20–40 seconds.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetSession}
              disabled={isLoading}
              className="mt-4"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-2" /> Reset &amp; Generate Fresh QR
            </Button>
          </div>
        )}

        {status === 'missing_config' && (
          <div className="flex flex-col items-center text-amber-500 text-center">
            <p className="font-bold">WhatsApp API URL is not configured.</p>
            <p className="text-sm text-muted-foreground mt-2">
              Set <code className="px-1.5 py-0.5 rounded bg-muted">NEXT_PUBLIC_WHATSAPP_API_URL</code> in your environment variables.
            </p>
          </div>
        )}

        {status === 'disconnected' && (
          <div className="flex flex-col items-center text-muted-foreground text-center">
            <p className="font-semibold text-foreground">Session disconnected.</p>
            <Button
              type="button"
              onClick={handleResetSession}
              disabled={isLoading}
              className="mt-4"
            >
              <RefreshCw className="w-4 h-4 mr-2" /> Generate New QR Code
            </Button>
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center text-red-500 text-center">
            <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
              <LogOut className="w-8 h-8" />
            </div>
            <p className="font-bold">Failed to reach the server.</p>
            <p className="text-sm text-muted-foreground mt-2">Make sure Render is running.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={fetchStatus}
              className="mt-4"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-2" /> Retry Connection
            </Button>
          </div>
        )}

        {status === 'qr' && qrCode && (
          <div className="flex flex-col items-center animate-in fade-in zoom-in duration-500">
            <div className="bg-white p-4 rounded-xl shadow-lg border border-border/50 mb-6">
              <img src={qrCode} alt="WhatsApp QR Code" className="w-64 h-64" />
            </div>
            <p className="text-sm font-medium text-foreground flex items-center gap-2">
              <QrCode className="w-4 h-4" /> Open WhatsApp {'>'} Linked Devices {'>'} Link a Device
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Scanning this code will link your WhatsApp specifically to account <span className="text-primary font-medium">{accountName}</span>.
            </p>
          </div>
        )}

        {status === 'connected' && (
          <div className="flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="w-24 h-24 bg-green-500/10 rounded-full flex items-center justify-center mb-6 border-4 border-green-500/20">
              <CheckCircle2 className="w-12 h-12 text-green-500" />
            </div>
            <h3 className="text-2xl font-bold text-foreground mb-2">Connected & Ready!</h3>
            <p className="text-muted-foreground text-center max-w-md mb-2">
              WhatsApp for <strong className="text-foreground">{accountName}</strong> is actively connected.
            </p>
            {phoneNumber && (
              <p className="text-sm font-mono text-primary font-semibold mb-6">
                Active Sender: +{phoneNumber}
              </p>
            )}
            <Button onClick={handleLogout} variant="destructive" className="shadow-lg shadow-red-500/20 mt-2">
              <LogOut className="w-4 h-4 mr-2" /> Disconnect This Account
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
