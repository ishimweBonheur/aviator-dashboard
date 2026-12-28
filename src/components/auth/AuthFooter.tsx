import { brandConfig } from '@/config/brand.config'
import { LockKeyhole } from 'lucide-react'

export default function AuthFooter() {
  return <footer className="flex items-center gap-2 type-caption text-auth-muted">
    <LockKeyhole size={14} /> {brandConfig.name} · Restricted to authorized staff
  </footer>
}
