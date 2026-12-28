import { Navigate, type RouteObject } from 'react-router-dom'
import PermissionRoute from '@/routes/guards/PermissionRoute'
import { Live, Rounds, Detail, Fairness, Service, GameLayout } from '@/layouts/GameLayout'

export const gameRoutes: RouteObject = {
  element: <PermissionRoute permissions={['rounds.view']}><GameLayout/></PermissionRoute>,
  children: [
    { path: '/game/live', element: <Live/> },
    { path: '/game/rounds', element: <Rounds/> },
    { path: '/game/rounds/:id', element: <Detail/> },
    { path: '/game/fairness', element: <Fairness/> },
    { path: '/game/service', element: <Service/> },
    { path: '/game/current', element: <Navigate replace to="/game/live"/> },
    { path: '/rounds', element: <Navigate replace to="/game/rounds"/> },
  ],
}
