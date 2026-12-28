import { useLayoutEffect, useState, type ReactNode } from 'react'
import { ThemeContext, themes, type Theme } from '@/hooks/shared/useTheme'

export default function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, update] = useState<Theme>(() =>
    themes.find(value => value === document.documentElement.dataset.theme) ?? 'dark'
  )

  useLayoutEffect(() => {
    const root = document.documentElement
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      root.dataset.theme = theme
      root.classList.toggle('dark', theme === 'dark' || (theme === 'system' && media.matches))
    }
    apply()
    if (theme !== 'system') return
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])

  function setTheme(next: Theme) {
    update(next)
    try {
      localStorage.setItem('aviator-theme', next)
    } catch {
      // Keep the selection in memory when browser storage is disabled.
    }
  }

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>
}
