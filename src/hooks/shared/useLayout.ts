import { createContext, useContext } from 'react'

export const LayoutContext = createContext<{
  collapsed: boolean
  toggle: () => void
  setMobile: (open: boolean) => void
} | null>(null)

export function useLayout() {
  const layout = useContext(LayoutContext)
  if (!layout) throw new Error('DashboardLayout required')
  return layout
}
