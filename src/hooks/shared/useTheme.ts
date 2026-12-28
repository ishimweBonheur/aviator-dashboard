import { createContext, useContext } from 'react'

export const themes = ['light', 'dark', 'system'] as const
export type Theme = typeof themes[number]

export const ThemeContext = createContext<{
  theme: Theme
  setTheme: (theme: Theme) => void
} | null>(null)

export function useTheme() {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('useTheme requires a ThemeProvider')
  return value
}
