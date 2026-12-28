import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { realtimeConnection as stream, useRealtimeStore } from '@/services/websocket/realtime.service'
import type { GameSnapshot } from '@/types/realtime.types'
import { useActivity } from '@/hooks/auth/useActivity'
import { ApiError } from '@/services/api/ApiError'

export function useStream(load: (signal: AbortSignal) => Promise<GameSnapshot>, protectedRead = false) {
  const client = useQueryClient()
  const active = useActivity()
  const allowed = useRef(true)
  const firstVisit = useRef(true)
  const generation = useRealtimeStore(s => s.generation)
  const connected = useRealtimeStore(s => s.connection === 'connected')

  useEffect(() => {
    if (active) {
      firstVisit.current = false
      allowed.current = true
      const state = useRealtimeStore.getState()
      if (state.recovery === 'error' && state.connection === 'connected') stream.requestSnapshot()
      void client.refetchQueries({ queryKey: ['betting','reports'], type: 'active', predicate: q => q.state.isInvalidated })
      void client.refetchQueries({ queryKey: ['game'], type: 'active', predicate: q => q.state.isInvalidated })
    } else if (firstVisit.current) {
      const timer = window.setTimeout(() => { allowed.current = false }, 15000)
      return () => clearTimeout(timer)
    } else {
      allowed.current = false
    }
  }, [active, client])

  useEffect(() => stream.retain(), [])
  useEffect(() => {
    if (!connected || !generation) return
    const key = ['game','current',protectedRead]
    let disposed = false
    let fetching = false
    let lastCheck = Date.now()
    const permitted = () => allowed.current && !document.hidden
    const invalidate = (name: string, id?: number) => {
      const queryKey = id ? ['game',name,String(id)] : ['game',name]
      void client.invalidateQueries({ queryKey, refetchType: permitted() ? 'active' : 'none' })
    }
    const refreshBets = () => {
      void client.invalidateQueries({ queryKey: ['betting','reports'], refetchType: permitted() ? 'active' : 'none' },
        { cancelRefetch: false })
    }
    let firstSnapshot = true
    async function recover() {
      if (fetching || disposed) return
      if (!permitted()) {
        stream.failRecovery('Monitoring paused while inactive. Resume to synchronize.')
        return
      }
      fetching = true
      stream.beginRecovery()
      try {
        for (let pass = 0; pass < 2; pass++) {
          const snapshot = await client.fetchQuery({ queryKey: key, queryFn: ({ signal }) => load(signal), retry: false, staleTime: 0 })
          if (disposed || useRealtimeStore.getState().generation !== generation) return
          lastCheck = Date.now()
          if (!stream.reconcile(snapshot, pass === 1)) break
        }
        if (!firstSnapshot || generation > 1) {
          if (generation > 1) refreshBets()
          invalidate('history')
          invalidate('completed')
          invalidate('detail')
          invalidate('round')
        }
        firstSnapshot = false
      } catch (err) {
        if (!disposed) stream.failRecovery(err instanceof ApiError && err.status === 403 ? err.message : undefined)
      } finally {
        fetching = false
      }
    }
    stream.setRecoveryHandler(recover)
    void recover()
    const watchdog = window.setInterval(() => {
      const state = useRealtimeStore.getState()
      if (state.recovery === 'ready' && Date.now() - Math.max(lastCheck, state.lastEvent ?? 0) > 30000) {
        stream.failRecovery('Stale data. Reconnecting to the event stream.')
        stream.reconnect()
      }
    }, 2000)
    let timers: number[] = []
    let batch: number | undefined
    let followUp: number | undefined
    const unsubscribe = stream.subscribeEvents(event => {
      if (event.type.startsWith('BET_') || event.type === 'ROUND_SETTLED') {
        // Coalesce bursts and check once more after the reporting projection catches up.
        batch ??= window.setTimeout(() => {
          batch = undefined
          refreshBets()
        }, 450)
        clearTimeout(followUp)
        followUp = window.setTimeout(refreshBets, 3000)
      }
      if (!event.type.startsWith('ROUND_')) return
      void client.invalidateQueries({ queryKey: ['admin','game/status'], refetchType: permitted() ? 'active' : 'none' })
      invalidate('detail',event.round_id)
      invalidate('round',event.round_id)
      if (event.type !== 'ROUND_SETTLED') return
      invalidate('history')
      invalidate('completed')
      timers.forEach(clearTimeout)
      timers = [1500,5000,12000].map(ms => window.setTimeout(() => {
        const latest = client.getQueryData<{ id: number }[]>(['game','completed'])
        if (!latest?.some(row => row.id === event.round_id)) invalidate('completed')
        if (ms === 1500) {
          invalidate('history')
          invalidate('detail',event.round_id)
          invalidate('round',event.round_id)
        }
      }, ms))
    })
    return () => {
      disposed = true
      window.clearInterval(watchdog)
      timers.forEach(clearTimeout)
      clearTimeout(batch)
      clearTimeout(followUp)
      unsubscribe()
      stream.setRecoveryHandler(null)
      void client.cancelQueries({ queryKey: key })
    }
  }, [client, connected, generation, load, protectedRead])
}
