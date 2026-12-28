import { useAuthStore } from '@/stores/auth.store'
import { useAccount } from '@/hooks/auth/useSession'
import { ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

export default function UserDropdown() {
  const user = useAccount()
  const setToken = useAuthStore(state => state.setToken)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" aria-label="Account menu" className="h-11 px-1">
          <span className="grid size-9 place-items-center rounded-full bg-foreground font-semibold text-background">{user.initials}</span>
          <span className="sr-only">{user.name}</span><ChevronDown className="hidden sm:block"/>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild><Link to="/profile">My profile</Link></DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setToken(null)}>Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>

  )
}
