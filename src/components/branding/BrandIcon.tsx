import icon from '@/assets/branding/logo-icon.svg'
import inverse from '@/assets/branding/logo-icon-white.svg'
import { brandConfig } from '@/config/brand.config'

export type BrandVariant = 'auto' | 'light' | 'dark' | 'white'

export default function BrandIcon({ variant = 'auto', size = 36, alt = brandConfig.name, className }: {
  variant?: BrandVariant
  size?: number
  alt?: string
  className?: string
}) {
  return <span className={className} style={{ display: 'inline-block', width: size, maxWidth: '100%' }}>
    {variant === 'auto' && <img className="w-full dark:hidden" src={icon} alt={alt}/>}
    <img className={variant === 'auto' ? 'hidden w-full dark:block' : 'w-full'}
      src={variant === 'light' ? icon : inverse} alt={alt}/>
  </span>
}
