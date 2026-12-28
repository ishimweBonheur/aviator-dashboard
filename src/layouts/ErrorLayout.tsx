import { Outlet } from 'react-router-dom'

export default function ErrorLayout() {
  return (
    <main className="grid min-h-dvh place-items-center bg-content p-(--page-padding)">
      <Outlet />
    </main>
  )
}
