import { brandConfig } from '@/config/brand.config'

export default function BrandWordmark({ className = '' }: { className?: string }) {
  return <span className={`font-heading font-extrabold tracking-tight ${className}`}>{brandConfig.name}</span>
}
