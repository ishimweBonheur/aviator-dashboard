import { Outlet, useLocation } from 'react-router-dom'

export default function Content() {
  const { pathname } = useLocation()
  return (
    <main key={pathname.startsWith('/game/') ? '/game' : pathname.startsWith('/betting/') ? '/betting' : pathname} tabIndex={0} className="dashboard-surface flex-1 overflow-y-auto bg-content p-(--page-padding) focus-visible:-outline-offset-2">
      <div className="mx-auto max-w-[100rem]"><Outlet /></div>
    </main>
  )
}
