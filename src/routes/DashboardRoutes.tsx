import OverviewPage from '@/pages/dashboard/OverviewPage'
import type { RouteObject } from 'react-router-dom'
import RequireStaff from '@/routes/guards/RequireStaff'
import DashboardPage from '@/pages/dashboard/DashboardPage'
import ProfilePage from '@/pages/profile/ProfilePage'
import { pages, profile } from '@/config/navigation.config'

export const dashboardRoutes: RouteObject = {
  element: <RequireStaff />,
  children: [
    { index: true },
    ...pages.map(page => ({
      path: page.path,
      element: page.resource === 'overview' ? <OverviewPage /> : <DashboardPage key={page.path} page={page} />,
    })),
    { path: profile.path, element: <ProfilePage /> },
  ],
}
