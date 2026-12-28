import type { ReactNode } from 'react'
import { BrowserRouter } from 'react-router-dom'
import ThemeProvider from '@/providers/ThemeProvider'
import QueryProvider from '@/providers/QueryProvider'
import AuthProvider from '@/providers/AuthProvider'

export default function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <QueryProvider>
        <AuthProvider>
          <BrowserRouter>{children}</BrowserRouter>
        </AuthProvider>
      </QueryProvider>
    </ThemeProvider>
  )
}
