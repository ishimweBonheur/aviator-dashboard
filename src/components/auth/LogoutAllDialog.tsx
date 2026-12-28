import { Dialog } from 'radix-ui'
import { Button } from '@/components/ui/button'
import { signOut } from '@/services/auth/session.service'

export default function LogoutAllDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (value: boolean) => void }) {
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-overlay/70"/>
      <Dialog.Content className="fixed top-1/2 left-1/2 z-50 grid w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 gap-5 rounded-xl border bg-card p-6">
        <Dialog.Title className="type-section">Sign out from all devices?</Dialog.Title>
        <Dialog.Description>Every active session for your account will be revoked, including this one.</Dialog.Description>
        <div className="flex flex-wrap justify-end gap-2">
          <Dialog.Close asChild><Button variant="outline">Cancel</Button></Dialog.Close>
          <Button onClick={() => signOut('all')}>Confirm sign out</Button>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}
