import { Dialog } from 'radix-ui'
import { UserPlus, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import SignupForm from '@/components/auth/SignupForm'

export default function CreateAccountDialog({ player }: { player: boolean }) {
  const [params, setParams] = useSearchParams()
  const label = player ? 'Create player' : 'Create staff'
  function setOpen(open: boolean) {
    const next = new URLSearchParams(params)
    if (open) next.set('create', '1')
    else next.delete('create')
    setParams(next, { replace: true, preventScrollReset: true })
  }

  return <Dialog.Root open={params.get('create') === '1'} onOpenChange={setOpen}>
    <Dialog.Trigger asChild>
      <Button className="ml-auto"><UserPlus/>{label}</Button>
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-overlay/70"/>
      <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92dvh] w-[min(94vw,36rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border bg-card p-5 shadow-sm sm:p-7"
        onPointerDownOutside={event => event.preventDefault()}>
        <Dialog.Title className="type-section pr-10">{label} account</Dialog.Title>
        <Dialog.Description className="mt-1 mb-5 type-description text-muted-foreground">
          {player ? 'Register a player without staff access.' : 'Enter the staff member’s details and select their role.'}
        </Dialog.Description>
        <Dialog.Close asChild><Button className="absolute top-3 right-3" variant="ghost" size="icon" aria-label="Close"><X/></Button></Dialog.Close>
        <SignupForm player={player} onClose={() => setOpen(false)}/>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}
