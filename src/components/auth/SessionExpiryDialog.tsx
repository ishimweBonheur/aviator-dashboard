import BrandLogo from '@/components/branding/BrandLogo'
import { Dialog } from 'radix-ui'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { deadline, expired, handleTerminal, refresh, signOut } from '@/services/auth/session.service'
import { useAuthStore } from '@/stores/auth.store'

export default function SessionExpiryDialog({ active }: { active: boolean }) {
  const grant = useAuthStore(state => state.grant)
  const [warning, setWarning] = useState(0)
  const [dismissed, setDismissed] = useState(0)
  useEffect(() => {
    if (!grant) return
    const end = deadline(grant.session)
    const renewAt = Date.parse(grant.access_expires_at) - 30000
    const check = () => {
      if (Date.now() >= end) handleTerminal(expired(grant.session), grant.token)
      else if (Date.now() >= end - 60000) setWarning(end)
      else if (active && !document.hidden && Date.now() >= renewAt) void refresh().catch(() => {})
    }
    const warningTimer = window.setTimeout(check, Math.max(0, end - Date.now() - 60000))
    const timer = window.setTimeout(check, Math.max(0, end - Date.now()))
    const tick = window.setInterval(check, 2500)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearTimeout(warningTimer)
      clearTimeout(timer)
      clearInterval(tick)
      document.removeEventListener('visibilitychange', check)
    }
  }, [grant, active])
  if (!grant) return null
  const absolute = Date.parse(grant.session.expires_at) === warning
  return <Dialog.Root open={warning === deadline(grant.session) && warning !== dismissed} onOpenChange={() => setDismissed(warning)}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[60] bg-overlay/70"/>
      <Dialog.Content className="fixed top-1/2 left-1/2 z-[61] grid w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg border bg-card p-6">
        <BrandLogo size={152}/>
        <Dialog.Title className="type-section">Session ending soon</Dialog.Title>
        <Dialog.Description>
          {absolute ? 'Your session ends' : 'Your inactivity deadline is'} at {new Date(warning).toLocaleTimeString()}.
          Save your work before signing in again.
        </Dialog.Description>
        <Dialog.Close asChild><Button variant="outline">Dismiss</Button></Dialog.Close>
        <Button onClick={() => signOut()}>Sign out</Button>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}
