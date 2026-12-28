import { ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

export default function AuthSecurityBadge() {
  return <Badge className="mb-5 gap-1.5 bg-brand-muted px-3 py-1.5 type-caption text-link">
    <ShieldCheck className="size-4"/> Secure administration portal
  </Badge>
}
