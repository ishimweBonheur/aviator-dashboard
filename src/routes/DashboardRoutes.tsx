import { bettingRoutes } from './BettingRoutes'
import { gameRoutes } from './GameRoutes'
import type { RouteObject } from 'react-router-dom'
import ProtectedRoute from '@/routes/guards/ProtectedRoute'
import PermissionRoute from '@/routes/guards/PermissionRoute'
import DashboardLayout from '@/layouts/DashboardLayout'
import OverviewPage from '@/pages/dashboard/OverviewPage'
import DashboardPage from '@/pages/dashboard/DashboardPage'
import ProfilePage from '@/pages/profile/ProfilePage'
import SessionsPage from '@/pages/profile/SessionsPage'
import SignupPage from '@/pages/auth/SignupPage'
import { pages, profile, sessions } from '@/config/navigation.config'

export const dashboardRoutes: RouteObject = {
  element: <ProtectedRoute />,
  children: [
    { index: true, element: null },
    { path: '/signup', element: <PermissionRoute permissions={['staff.manage']}><SignupPage /></PermissionRoute> },
    { element: <DashboardLayout />, children: [
      gameRoutes,
      ...bettingRoutes,
      ...pages.filter(page => !page.path.startsWith('/betting/')).filter(page => !page.path.startsWith('/game/') || page.resource === 'game/status').map(page => ({
        path: page.path,
        element: <PermissionRoute permissions={page.permissions}>
          {page.resource === 'overview' ? <OverviewPage /> : <DashboardPage key={page.path} page={page} />}
        </PermissionRoute>,
      })),
      { path: profile.path, element: <PermissionRoute permissions={profile.permissions}><ProfilePage /></PermissionRoute> },
      { path: sessions.path, element: <SessionsPage /> },
    ] },
  ],
}
