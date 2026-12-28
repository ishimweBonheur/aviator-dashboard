import { useEffect } from 'react'
import { toast } from 'sonner'
import { Card } from '@/components/ui/card'
import { useAccount } from '@/hooks/auth/useSession'
import { syncProfile } from '@/services/auth/session.service'
import { apiError } from '@/services/api/ApiError'

export default function ProfilePage() {
  const user = useAccount()
  useEffect(() => { void syncProfile().catch(error => toast.error(apiError(error).message, { id: 'profile' })) }, [])
  return <Card className="gap-2 p-6">
    <h2 className="type-page break-words">{user.name}</h2>
    <p className="break-all">{user.email}</p>
    <p className="text-muted-foreground">{user.role} · {user.status}</p>
  </Card>
}
