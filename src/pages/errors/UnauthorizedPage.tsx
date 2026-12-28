import BrandLogo from '@/components/branding/BrandLogo'
import { Button } from '@/components/ui/button'
import { signOut } from '@/services/auth/session.service'

export default function UnauthorizedPage() {
  return <main className="mx-auto grid min-h-dvh max-w-md content-center gap-4 p-6">
    <BrandLogo size={152}/>
    <h1>Administration access required</h1>
    <p>This account has no access to the administration portal. Contact your administrator or switch accounts.</p>
    <Button onClick={() => signOut()}>Sign out</Button>
  </main>
}
