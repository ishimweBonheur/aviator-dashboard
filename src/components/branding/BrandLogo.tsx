import light from '@/assets/branding/logo-light.svg'
import dark from '@/assets/branding/logo-dark.svg'
import white from '@/assets/branding/logo-white.svg'
import { brandConfig } from '@/config/brand.config'
import BrandIcon, { type BrandVariant } from './BrandIcon'
import BrandWordmark from './BrandWordmark'

const logos = { light, dark, white }

type Props = {
  variant?: BrandVariant | 'icon'
  size?: number
  subtitle?: boolean
  tagline?: boolean
  alt?: string
  className?: string
}

export default function BrandLogo({ variant = 'auto', size, subtitle = true, tagline = false,
  alt = subtitle ? brandConfig.fullName : brandConfig.name, className = '' }: Props) {
  if (variant === 'icon') return <BrandIcon size={size} alt={alt} className={className}/>
  const width = size ?? 184
  return <span className={`inline-flex max-w-full flex-col ${className}`} style={{ width }}>
    {subtitle ? <>
      {variant === 'auto' && <img className="w-full dark:hidden" width="810" height="218" src={light} alt={alt}/>}
      <img className={variant === 'auto' ? 'hidden w-full dark:block' : 'w-full'}
        width="810" height="218" src={variant === 'auto' ? dark : logos[variant]} alt={alt}/>
    </> : <span role="img" aria-label={alt} className="flex items-center justify-between leading-none"
      style={{ fontSize: width / 6 }}>
      <BrandIcon variant={variant} size={width * 0.29} alt=""/>
      <BrandWordmark className={variant === 'auto' ? 'text-brand dark:text-brand-inverse'
        : variant === 'light' ? 'text-brand' : 'text-brand-inverse'}/>
    </span>}
    {tagline && <span className="mt-2 text-center type-caption">{brandConfig.tagline}</span>}
  </span>
}
