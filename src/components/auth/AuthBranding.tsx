import BrandLogo from '@/components/branding/BrandLogo'
import { brandConfig } from '@/config/brand.config'
import { Activity, ChartNoAxesCombined, ShieldCheck } from 'lucide-react'

const features = [
  { icon: Activity, label: 'Round and payment monitoring' },
  { icon: ChartNoAxesCombined, label: 'Performance reports' },
  { icon: ShieldCheck, label: 'Role-based access controls' },
]

export default function AuthBranding() {
  return <aside className="auth-panel relative hidden min-w-0 flex-col justify-between overflow-hidden px-8 py-9 md:flex lg:px-12 xl:px-16">
    <BrandLogo variant="white" size={252} className="mb-12"/>
    <div className="max-w-md pb-6 lg:pb-12">
      <h2 className="type-auth-heading">{brandConfig.tagline}</h2>
      <p className="mt-4 leading-6 opacity-85">{brandConfig.introduction}</p>
      <ul className="mt-8 space-y-4">
        {features.map(({ icon: Icon, label }) => <li className="flex items-center gap-3 font-medium" key={label}>
          <Icon className="size-9 shrink-0 rounded-lg border border-current/15 bg-current/10 p-2" />{label}
        </li>)}
      </ul>
    </div>
  </aside>
}
