import { lazy, Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { useStream } from '@/hooks/game/useStream'
import { readPublicGameSnapshot } from '@/services/api/game.service'
import { Pending } from '@/components/game/Common'

export const BettingReport = lazy(() => import('@/pages/betting/BettingReport'))

export default function BettingLayout() {
  useStream(readPublicGameSnapshot)
  return <Suspense fallback={<Pending/>}><Outlet/></Suspense>
}
