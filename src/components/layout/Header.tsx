import PaymentAlerts from '@/components/layout/PaymentAlerts'
import ThemeSwitcher from '@/components/layout/ThemeSwitcher'
import UserDropdown from '@/components/layout/UserDropdown'
import { Menu } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { pages, profile, sessions } from '@/config/navigation.config'
import { useLayout } from '@/hooks/shared/useLayout'

export default function Header() {
  const { pathname } = useLocation()
  const { setMobile } = useLayout()
  return (
    <header className="sticky top-0 z-10 flex h-(--header-height) shrink-0 items-center gap-1 border-b border-header-border bg-header px-(--page-padding) text-header-foreground">
      <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open navigation" onClick={() => setMobile(true)}><Menu /></Button>
      <h1 className="mr-auto truncate text-base font-semibold">{[...pages, profile, sessions].find(p => p.path === pathname)?.label}</h1>
      <ThemeSwitcher />
      <PaymentAlerts />

      <div className="mx-3 hidden h-6 border-l sm:block"/>
      <UserDropdown />
    </header>
  )
}
