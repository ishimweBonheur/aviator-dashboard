import { Navigate, type RouteObject } from 'react-router-dom'
import PermissionRoute from '@/routes/guards/PermissionRoute'
import { resources } from '@/schemas/betting.schema'
import BettingLayout, { BettingReport } from '@/layouts/BettingLayout'
import ServiceMonitor from '@/components/dashboard/ServiceMonitor'

export const bettingRoutes: RouteObject[] = [
  ...resources.map(resource => ({ path: '/' + resource, element: <Navigate replace to={'/betting/' + resource}/> })),
  { path: '/betting/service', element: <PermissionRoute permissions={['reports.view']}>
    <ServiceMonitor service="betting"/>
  </PermissionRoute> },
  { element: <PermissionRoute permissions={['reports.view']}><BettingLayout/></PermissionRoute>,
    children: resources.map(resource => ({ path: '/betting/' + resource, element: <BettingReport key={resource} resource={resource}/> })) },
]
