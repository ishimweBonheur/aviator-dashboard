import BrandLogo from '@/components/branding/BrandLogo'
import { useEffect, useLayoutEffect, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { useAuthStore } from '@/stores/auth.store'
import { useActivity } from '@/hooks/auth/useActivity'
import { initialize, refresh, signOut, syncProfile } from '@/services/auth/session.service'
import { Button } from '@/components/ui/button'
import SessionExpiryDialog from '@/components/auth/SessionExpiryDialog'

export default function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient()
  const { status, error, pendingLogout, grant } = useAuthStore()
  const active = useActivity()
  useLayoutEffect(() => {
    const unsubscribe = useAuthStore.subscribe((next, previous) => {
      if (next.grant?.session.id !== previous.grant?.session.id ||
          next.grant?.user.permissions.join() !== previous.grant?.user.permissions.join()) client.clear()
    })
    void initialize()
    return unsubscribe
  }, [client])

  useEffect(() => {
    let last = Date.now()
    const onIntent = () => {
      const current = useAuthStore.getState()
      if (current.status !== 'authenticated' || !current.grant?.user.permissions.includes('profile.view')) return
      if (Date.now() - last < 60000) return
      last = Date.now()
      void syncProfile().catch(() => {})
    }
    window.addEventListener('pointerdown', onIntent)
    window.addEventListener('keydown', onIntent)
    return () => {
      window.removeEventListener('pointerdown', onIntent)
      window.removeEventListener('keydown', onIntent)
    }
  }, [])

  if (status === 'initializing' || status === 'signing-out') {
    return <main className="grid min-h-dvh place-items-center content-center gap-4 bg-content" role="status">
      <BrandLogo/>
      {status === 'initializing' ? 'Checking your session…' : 'Signing out…'}
    </main>
  }
  if (status === 'unavailable') return <main className="mx-auto grid min-h-dvh max-w-sm content-center gap-4 p-6">
    <BrandLogo size={152}/>
    <h1 className="type-section">{pendingLogout ? 'Sign-out incomplete' : 'Session service unavailable'}</h1>
    <p role="alert">{error}</p>
    <Button onClick={() => pendingLogout ? signOut(pendingLogout) : refresh().catch(() => {})}>
      {pendingLogout ? 'Retry sign out' : 'Retry'}
    </Button>
    {!pendingLogout && grant && <Button variant="outline" onClick={() => signOut()}>Sign out</Button>}
  </main>
  return <>
    {children}
    <SessionExpiryDialog active={active}/>
    <Toaster toastOptions={{ classNames: { toast: 'bg-card text-card-foreground border-border' } }}/>
  </>
}
