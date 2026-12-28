import { lazy, Suspense } from 'react'
import { Outlet, useMatch } from 'react-router-dom'
import { useStream } from '@/hooks/game/useStream'
import { readCurrent, readPublicGameSnapshot } from '@/services/api/game.service'
import { Pending } from '@/components/game/Common'

export const Live = lazy(() => import('@/pages/game/LiveGamePage'))
export const Rounds = lazy(() => import('@/pages/game/GameRoundsPage'))
export const Detail = lazy(() => import('@/pages/game/RoundDetailsPage'))
export const Fairness = lazy(() => import('@/pages/game/GameFairnessPage'))
export const Service = lazy(() => import('@/pages/game/GameServicePage'))

export function GameLayout() {
  const live = !!useMatch('/game/live')
  useStream(live ? readCurrent : readPublicGameSnapshot, live)
  return <Suspense fallback={<Pending/>}><Outlet/></Suspense>
}

