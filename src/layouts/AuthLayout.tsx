import { Outlet } from 'react-router-dom'
import AuthHeader from '@/components/auth/AuthHeader'
import AuthFooter from '@/components/auth/AuthFooter'
import AuthBranding from '@/components/auth/AuthBranding'

export default function AuthLayout() {
  return (
    <div className="grid min-h-dvh bg-auth-background md:grid-cols-[55%_45%] lg:grid-cols-[60%_40%]">
      <div className="flex min-w-0 flex-col px-6 py-6 sm:px-10 sm:py-9 lg:px-14">
        <AuthHeader />
        <main className="mx-auto flex w-full max-w-[424px] flex-1 flex-col justify-center py-12">
          <Outlet />
        </main>
        <AuthFooter />
      </div>
      <AuthBranding />
    </div>
  )
}
