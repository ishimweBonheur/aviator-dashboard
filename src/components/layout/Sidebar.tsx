import { useAccount } from '@/hooks/auth/useSession'
import { ChevronsUpDown, PanelLeftClose, PanelLeftOpen, Send } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import Hint from '@/components/layout/Hint'
import SidebarNav from '@/components/layout/SidebarNav'
import { profile } from '@/config/navigation.config'
import { useLayout } from '@/hooks/shared/useLayout'

export default function Sidebar({ mobile = false }: { mobile?: boolean }) {
  const user = useAccount()
  const { collapsed, toggle, setMobile } = useLayout()
  const rail = collapsed && !mobile
  const collapseLabel = rail ? 'Expand sidebar' : 'Collapse sidebar'
  const close = () => setMobile(false)

  return (
    <div className="sidebar overflow-hidden whitespace-nowrap">
      <div className="flex h-20 shrink-0 items-center justify-between border-b border-sidebar-border px-5">
        {!rail && <div className="flex items-center gap-2.5 type-brand text-sidebar-foreground">
          <Send className="size-10 rounded-lg bg-sidebar-hover p-2 shadow-sm" />
          <span>Aviator<small className="block type-caption">Administration</small></span>
        </div>}
        {!mobile && <Hint label={collapseLabel}>
          <button aria-label={collapseLabel} onClick={toggle} className="rounded-md p-2 hover:bg-sidebar-hover">
            {rail ? <PanelLeftOpen size={19}/> : <PanelLeftClose size={19}/>}
          </button>
        </Hint>}
      </div>
      <SidebarNav rail={rail} />
      {user.permissions.includes('profile.view') && <div className="border-t border-sidebar-border p-2">
        <Hint label={profile.label}>
          <NavLink aria-label={profile.label} to={profile.path} onClick={close} className="flex items-center gap-3 rounded-md border border-sidebar-border p-2 hover:bg-sidebar-hover">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sidebar-active font-semibold text-sidebar-active-foreground">{user.initials}</span>
            {!rail && <><span className="flex min-w-0 flex-col"><strong className="truncate type-title text-sidebar-foreground">{user.name}</strong><span className="type-caption">{user.role}</span></span><ChevronsUpDown className="ml-auto size-4"/></>}
          </NavLink>
        </Hint>
      </div>}
    </div>
  )
}
