import { Navigate, useRoutes } from 'react-router-dom'
import ErrorLayout from '@/layouts/ErrorLayout'
import { authRoutes } from '@/routes/AuthRoutes'
import { dashboardRoutes } from '@/routes/DashboardRoutes'

export default function AppRoutes() {
  return useRoutes([
    authRoutes,
    dashboardRoutes,
    { element: <ErrorLayout />, children: [{ path: '*', element: <Navigate to="/" replace /> }] },
  ])
}
