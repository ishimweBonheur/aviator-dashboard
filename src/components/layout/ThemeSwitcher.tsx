import { themes, useTheme } from '@/hooks/shared/useTheme'
import { Monitor, Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

const icons = { light: Sun, dark: Moon, system: Monitor }

export default function ThemeSwitcher() {
  const { theme, setTheme } = useTheme()
  const Icon = icons[theme]
  return (
    <div className="flex items-center rounded-full border bg-muted p-0.5">
      {themes.filter(option => option !== 'system').map(option => {
        const Symbol = icons[option]
        return <button key={option} type="button" aria-label={option + ' mode'} aria-pressed={option === theme}
          onClick={() => setTheme(option)}
          className="hidden rounded-full p-1.5 text-muted-foreground hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground sm:block">
          <Symbol size={15}/>
        </button>
      })}
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-7 rounded-full sm:w-5" aria-label={`Theme: ${theme}`}><Icon className="sm:hidden"/><span className="hidden sm:block" aria-hidden>⌄</span></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Theme</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={value => {
          const next = themes.find(option => option === value)
          if (next) setTheme(next)
        }}>
          {themes.map(option => {
            const OptionIcon = icons[option]
            return <DropdownMenuRadioItem key={option} value={option} className="capitalize">
              <OptionIcon />{option}
            </DropdownMenuRadioItem>
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
    </div>
  )
}
