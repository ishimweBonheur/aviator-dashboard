import { Activity, ChartNoAxesCombined, Send, ShieldCheck } from 'lucide-react'

const features = [
  { icon: Activity, label: 'Round and payment monitoring' },
  { icon: ChartNoAxesCombined, label: 'Performance reports' },
  { icon: ShieldCheck, label: 'Role-based access controls' },
]

export default function AuthBranding() {
  return <aside className="auth-panel relative hidden min-w-0 flex-col justify-between overflow-hidden px-8 py-9 md:flex lg:px-12 xl:px-16">
    <div className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
      <Send className="size-10 rounded-lg border border-current/30 bg-current/10 p-2.5" /> Aviator
    </div>
    <div aria-hidden className="relative my-6 min-h-28 flex-1">
      <svg viewBox="0 0 440 200" className="absolute inset-0 m-auto max-h-full w-full overflow-visible" fill="none" stroke="currentColor">
        <path d="M-90 185 C160 208 260 124 196 95 C124 65 114 222 355 48" strokeDasharray="5 7" strokeWidth="1.6" opacity=".42"/>
        <Send x="354" y="5" width="48" height="48" strokeWidth="1.2" opacity=".8"/>
      </svg>
    </div>
    <div className="max-w-md pb-6 lg:pb-12">
      <h2 className="type-auth-heading">Aviator operations</h2>
      <p className="mt-4 leading-6 opacity-85">Track activity, review transactions and manage staff access from one workspace.</p>
      <ul className="mt-8 space-y-4">
        {features.map(({ icon: Icon, label }) => <li className="flex items-center gap-3 font-medium" key={label}>
          <Icon className="size-9 shrink-0 rounded-lg border border-current/15 bg-current/10 p-2" />{label}
        </li>)}
      </ul>
    </div>
  </aside>
}
