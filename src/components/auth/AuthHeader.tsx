import { Send } from 'lucide-react'
import ThemeSwitcher from '@/components/layout/ThemeSwitcher'

export default function AuthHeader() {
  return <header className="flex items-center justify-between">
    <div className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
      <Send className="size-10 rounded-lg bg-primary p-2.5 text-primary-foreground" /> Aviator
    </div>
    <ThemeSwitcher />
  </header>
}
