import SignupPage from '@/pages/auth/SignupPage'
import type { RouteObject } from 'react-router-dom'
import AuthLayout from '@/layouts/AuthLayout'
import LoginPage from '@/pages/auth/LoginPage'

export const authRoutes: RouteObject = {
  element: <AuthLayout />,
  children: [{ path: '/signup', element: <SignupPage /> }, { path: '/login', element: <LoginPage /> }],
}

