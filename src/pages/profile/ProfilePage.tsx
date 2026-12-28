import { Card } from '@/components/ui/card'
import { useAccount } from '@/hooks/auth/useSession'

export default function ProfilePage() {
  const user = useAccount()
  return <Card className="gap-2 p-6">
    <h2 className="type-page break-words">{user.name}</h2>
    <p className="break-all">{user.email}</p>
    <p className="text-muted-foreground">{user.role} · {user.status}</p>
  </Card>
}
