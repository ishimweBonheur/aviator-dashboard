import { useAccount } from '@/hooks/auth/useSession'
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { visibleGroups } from '@/config/navigation.config'
import { useLayout } from '@/hooks/shared/useLayout'
import Hint from '@/components/layout/Hint'

export default function SidebarNav({ rail }: { rail: boolean }) {
  const user = useAccount()
  const { toggle, setMobile } = useLayout()
  const close = () => setMobile(false)
  const { pathname } = useLocation()
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  return (
    <nav aria-label="Main" className="flex-1 space-y-6 overflow-y-auto overflow-x-hidden px-2 py-4">
      {visibleGroups(user.permissions).map(group => <section key={group.title} aria-label={group.title} className="space-y-1">
        {!rail && <h2 className="mb-2 px-3 type-group opacity-90">{group.title}</h2>}
        {group.items.map(item => {
          const Icon = item.icon
          const active = 'children' in item && item.children.some(p => p.path === pathname)
          const open = !rail && (expanded[item.label] ?? active)
          const control = 'children' in item ?
            <button aria-label={item.label} aria-expanded={open}
              className={`nav-item ${active ? 'bg-sidebar-hover text-sidebar-foreground' : ''}`}
              onClick={() => {
                if (rail) toggle()
                setExpanded({ ...expanded, [item.label]: !open })
              }}>
              <Icon />{!rail && <>{item.label}<ChevronDown className={`ml-auto transition-transform ${open ? 'rotate-180' : ''}`}/></>}
            </button> :
            <NavLink end={item.path !== '/game/rounds'} to={item.path} onClick={close} aria-label={item.label} className="nav-item">
              <Icon />{!rail && item.label}
            </NavLink>
          return <div key={item.label}>
            {rail ? <Hint label={item.label}>{control}</Hint> : control}
            {open && 'children' in item && <div className="mt-1 ml-5 space-y-1 border-l border-sidebar-border pl-3">
              {item.children.map(page => <NavLink key={page.path} className="nav-item" onClick={close} to={page.path}>{page.label}</NavLink>)}
            </div>}
          </div>
        })}
      </section>)}
    </nav>
  )
}
