import { LockKeyhole } from 'lucide-react'

export default function AuthFooter() {
  return <footer className="flex items-center gap-2 type-caption text-auth-muted">
    <LockKeyhole size={14} /> Restricted to authorized staff
  </footer>
}
