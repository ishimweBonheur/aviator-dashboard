import { useEffect, useState } from 'react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { LayoutContext } from '@/hooks/shared/useLayout'
import Sidebar from '@/components/layout/Sidebar'
import Header from '@/components/layout/Header'
import Content from '@/components/layout/Content'

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobile, setMobile] = useState(false)
  useEffect(() => {
    const desktop = matchMedia('(min-width: 48rem)')
    const close = () => setMobile(false)
    desktop.addEventListener('change', close)
    return () => desktop.removeEventListener('change', close)
  }, [])

  return (
    <LayoutContext.Provider value={{ collapsed, toggle: () => setCollapsed(v => !v), setMobile }}>
      <TooltipProvider delayDuration={150}>
        <div className="flex h-dvh overflow-hidden">
          <aside className={`hidden shrink-0 transition-[width] md:block ${collapsed ? 'w-(--rail-width)' : 'w-(--sidebar-width)'}`}>
            <Sidebar />
          </aside>
          <Sheet open={mobile} onOpenChange={setMobile}>
            <SheetContent side="left" aria-describedby={undefined} className="w-(--sidebar-width) max-w-[90vw] gap-0 border-0 p-0 text-sidebar-foreground">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <Sidebar mobile />
            </SheetContent>
          </Sheet>
          <div className="flex min-w-0 flex-1 flex-col">
            <Header />
            <Content />
          </div>
        </div>
      </TooltipProvider>
    </LayoutContext.Provider>
  )
}
