import { brandConfig } from '@/config/brand.config'
import { useTheme, themes } from '@/hooks/shared/useTheme'
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAccount } from '@/hooks/auth/useSession'
import { signOut } from '@/services/auth/session.service'
import PermissionGate from '@/components/auth/PermissionGate'
import LogoutAllDialog from '@/components/auth/LogoutAllDialog'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'

export default function UserDropdown() {
  const { theme, setTheme } = useTheme()
  const user = useAccount()
  const [confirm, setConfirm] = useState(false)
  return <>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" aria-label="Account menu" className="h-11 px-1">
          <span className="grid size-9 place-items-center rounded-full bg-foreground font-semibold text-background">{user.initials}</span>
          <span className="sr-only">{user.name}</span><ChevronDown className="hidden sm:block"/>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <div className="mb-1 border-b p-2 break-words">
          <p className="type-title">{user.name}</p>
          <p className="type-caption text-muted-foreground">{user.email} · {user.role}</p>
        </div>
        <PermissionGate permission="profile.view">
          <DropdownMenuItem asChild><Link to="/profile">My profile</Link></DropdownMenuItem>
        </PermissionGate>
        <DropdownMenuItem asChild><Link to="/sessions">Active sessions</Link></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>{brandConfig.name} theme</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={value => {
          const next = themes.find(option => option === value)
          if (next) setTheme(next)
        }}>
          {themes.map(option => <DropdownMenuRadioItem key={option} value={option} className="capitalize">{option}</DropdownMenuRadioItem>)}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()}>Sign out</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setConfirm(true)}>Sign out from all devices</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <LogoutAllDialog open={confirm} onOpenChange={setConfirm}/>
  </>
}
