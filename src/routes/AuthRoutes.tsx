import type { RouteObject } from 'react-router-dom'
import AuthLayout from '@/layouts/AuthLayout'
import GuestRoute from '@/routes/guards/GuestRoute'
import LoginPage from '@/pages/auth/LoginPage'

export const authRoutes: RouteObject = {
  element: <GuestRoute />,
  children: [{ element: <AuthLayout />, children: [{ path: '/login', element: <LoginPage /> }] }],
}
