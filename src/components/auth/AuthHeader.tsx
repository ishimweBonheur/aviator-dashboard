import BrandLogo from '@/components/branding/BrandLogo'
import ThemeSwitcher from '@/components/layout/ThemeSwitcher'

export default function AuthHeader() {
  return <header className="flex items-center justify-between">
    <BrandLogo size={174}/>
    <ThemeSwitcher />
  </header>
}
