import { useLayoutEffect, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth.store'

export default function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient()
  useLayoutEffect(() => useAuthStore.subscribe((current, previous) => {
    if (current.token !== previous.token) client.clear()
  }), [client])

  return children
}
