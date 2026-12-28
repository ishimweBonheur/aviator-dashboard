import BrandLogo from '@/components/branding/BrandLogo'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

export default function ForbiddenPage() {
  return <section className="space-y-4">
    <BrandLogo size={152}/>
    <h2>Access denied</h2>
    <p>You do not have permission to view this page.</p>
    <Button asChild><Link to="/">Return to workspace</Link></Button>
  </section>
}
