import { create } from 'zustand'
import { env } from '@/config/env.config'
import type { GameSnapshot, RealtimeEvent } from '@/types/realtime.types'
import { parseRealtimeMessage } from '@/types/realtime.types'

export type RealtimeConnection = 'disconnected' | 'connecting' | 'connected' | 'reconnecting' | 'error'
export type RecoveryStatus = 'idle' | 'syncing' | 'ready' | 'error'
type MonitoredRound = GameSnapshot['running']

type RealtimeState = {
  connection: RealtimeConnection
  lastEvent: number | null
  lastSnapshot: number | null
  generation: number
  recovery: RecoveryStatus
  recoveryError: string | null
  invalidEvents: number
  phaseEvent: RealtimeEvent | null
  multiplier: string | null
  multiplierRoundId: number | null
  countdown: number | null
  countdownRoundId: number | null
  phase: string | null
  runningRound: MonitoredRound
  upcomingRound: MonitoredRound
  activity: RealtimeEvent[]
}

const initialState: RealtimeState = {
  connection: 'disconnected',
  lastEvent: null, lastSnapshot: null,
  generation: 0,
  recovery: 'idle',
  recoveryError: null,
  invalidEvents: 0,
  phaseEvent: null,
  multiplier: null,
  multiplierRoundId: null,
  countdown: null,
  countdownRoundId: null,
  phase: null,
  runningRound: null,
  upcomingRound: null,
  activity: [],
}

export const useRealtimeStore = create<RealtimeState>(() => initialState)

type EventListener = (event: RealtimeEvent) => void
const lifecycleStage: Partial<Record<RealtimeEvent['type'], number>> = {
  ROUND_OPENED: 0,
  ROUND_STARTED: 1,
  ROUND_CRASHED: 2,
  ROUND_SETTLED: 3,
}

function snapshotMatches(snapshot: GameSnapshot, event: RealtimeEvent) {
  return [snapshot.running, snapshot.upcoming].some(round =>
    round?.id === event.round_id && round.round_number === event.round_number,
  )
}

function timestampNanoseconds(value: string) {
  const [whole, fraction] = value.slice(0, -1).split('.')
  const milliseconds = Date.parse(`${whole}Z`)
  return BigInt(milliseconds) * 1_000_000n + BigInt((fraction ?? '').padEnd(9, '0').slice(0, 9))
}

class RealtimeConnectionManager {
  private socket: WebSocket | null = null
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private startTimer: ReturnType<typeof setTimeout> | null = null
  private listeners = new Set<EventListener>()
  private references = 0
  private attempts = 0
  private active = false
  private recovering = false
  private recoveryHandler: (() => void) | null = null
  private snapshot: GameSnapshot | null = null
  private buffered: RealtimeEvent[] = []
  private seen = new Set<string>()
  private seenOrder: string[] = []
  private eventTimes = new Map<string, bigint>()
  private stages = new Map<number, number>()
  private stageTimes = new Map<number, bigint>()
  private invalidReported = false

  retain() {
    this.references++
    if (this.references === 1) {
      this.startTimer = setTimeout(() => {
        this.startTimer = null
        if (this.references) this.start()
      }, 0)
    }
    return () => {
      this.references = Math.max(0, this.references - 1)
      if (!this.references) {
        if (this.startTimer) clearTimeout(this.startTimer)
        this.startTimer = null
        if (this.active) this.stop()
      }
    }
  }

  subscribeEvents(listener: EventListener) {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  setRecoveryHandler(handler: (() => void) | null) {
    this.recoveryHandler = handler
  }

  requestSnapshot() {
    if (!this.active || (this.recovering && useRealtimeStore.getState().recovery === 'syncing')) return
    this.beginRecovery()
    this.recoveryHandler?.()
  }

  beginRecovery() {
    if (!this.active) return
    this.recovering = true
    useRealtimeStore.setState({ recovery: 'syncing', recoveryError: null })
  }

  reconcile(snapshot: GameSnapshot, finalAttempt = false) {
    if (!this.active) return false
    this.snapshot = snapshot
    this.eventTimes.clear()
    this.stages.clear()
    this.stageTimes.clear()
    if (snapshot.running?.status === 'RUNNING') {
      this.stages.set(snapshot.running.id, 1)
    }
    const pending = this.buffered
    this.buffered = []
    const unmatched: RealtimeEvent[] = []

    useRealtimeStore.setState({
      multiplier: snapshot.current_multiplier ?? null,
      multiplierRoundId: snapshot.running?.id ?? null,
      countdown: snapshot.seconds_remaining,
      countdownRoundId: snapshot.upcoming?.id ?? null,
      phase: snapshot.phase,
      runningRound: snapshot.running,
      upcomingRound: snapshot.upcoming,
      lastSnapshot: Date.now(),
      phaseEvent: null,
    })

    for (const event of pending) {
      if (timestampNanoseconds(event.timestamp) <= timestampNanoseconds(snapshot.server_time)) continue
      if (!snapshotMatches(snapshot, event)) {
        unmatched.push(event)
        continue
      }
      this.process(event)
    }

    if (unmatched.length && !finalAttempt) {
      this.buffered = unmatched
      this.recovering = true
      useRealtimeStore.setState({ recovery: 'syncing' })
      return true
    }

    if (unmatched.length) {
      this.failRecovery()
      return false
    }
    this.recovering = false
    useRealtimeStore.setState({ recovery: 'ready', recoveryError: null })
    return false
  }

  failRecovery(message = 'Current game state could not be refreshed. Retry synchronization.') {
    if (!this.active) return
    this.recovering = true
    useRealtimeStore.setState({
      recovery: 'error',
      recoveryError: message,
    })
  }

  private start() {
    if (this.active) return
    this.active = true
    this.attempts = 0
    this.connect()
  }

  private stop() {
    this.active = false
    this.recovering = false
    this.snapshot = null
    this.buffered = []
    this.recoveryHandler = null
    this.eventTimes.clear()
    this.stages.clear()
    this.stageTimes.clear()
    this.seen.clear()
    this.seenOrder = []
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
    this.reconnectTimer = null
    if (this.startTimer) clearTimeout(this.startTimer)
    this.startTimer = null
    const socket = this.socket
    this.socket = null
    if (socket) {
      socket.onopen = null
      socket.onmessage = null
      socket.onerror = null
      socket.onclose = null
      socket.close()
    }
    useRealtimeStore.setState({ ...initialState })
  }

  reconnect() {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.close()
  }

  private connect() {
    if (!this.active || this.socket) return
    useRealtimeStore.setState({ connection: this.attempts ? 'reconnecting' : 'connecting' })
    try {
      const url = new URL(env.wsUrl)
      if (url.search || url.hash) throw new Error('Realtime URL cannot include query parameters or a fragment.')
      const socket = new WebSocket(url)
      this.socket = socket
      socket.onopen = () => {
        if (this.socket !== socket || !this.active) return
        this.attempts = 0
        this.recovering = true
        this.snapshot = null
        this.buffered = []
        useRealtimeStore.setState(state => ({
          connection: 'connected',
          generation: state.generation + 1,
          recovery: 'syncing',
          recoveryError: null,
        }))
      }
      socket.onmessage = message => {
        if (this.socket !== socket) return
        const event = parseRealtimeMessage(message.data)
        if (!event) {
          useRealtimeStore.setState(state => ({ invalidEvents: state.invalidEvents + 1 }))
          if (!this.invalidReported) {
            this.invalidReported = true
            console.warn('Ignored an invalid message from the public realtime stream.')
          }
          return
        }
        this.receive(event)
      }
      socket.onerror = () => {
        if (this.socket === socket) useRealtimeStore.setState({ connection: 'reconnecting' })
      }
      socket.onclose = () => {
        if (this.socket !== socket) return
        this.socket = null
        this.scheduleReconnect()
      }
    } catch (error) {
      console.error('Could not open the public realtime connection.', error)
      useRealtimeStore.setState({ connection: 'error' })
      this.scheduleReconnect()
    }
  }

  private scheduleReconnect() {
    if (!this.active || !this.references || this.reconnectTimer) return
    useRealtimeStore.setState({ connection: 'reconnecting', recovery: 'syncing' })
    const cap = Math.min(30000, 500 * 2 ** this.attempts)
    const delay = Math.floor(cap * (0.5 + Math.random() * 0.5))
    this.attempts++
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null
      this.connect()
    }, delay)
  }

  private receive(event: RealtimeEvent) {
    const fingerprint = JSON.stringify(event) // A cancelled panel can reuse its bet ID.
    if (this.seen.has(fingerprint)) return
    this.seen.add(fingerprint)
    this.seenOrder.push(fingerprint)
    if (this.seenOrder.length > 512) {
      const oldest = this.seenOrder.shift()
      if (oldest) this.seen.delete(oldest)
    }

    if (event.type === 'ROUND_SETTLED' && (this.recovering || !this.snapshot || !snapshotMatches(this.snapshot, event))) {
      for (const listener of this.listeners) listener(event)
    }
    if (this.recovering || !this.snapshot) {
      this.buffered.push(event)
      if (this.buffered.length > 128) {
        this.buffered = this.buffered.slice(-128)
        useRealtimeStore.setState({ recovery: 'error', recoveryError: 'Realtime recovery buffer overflowed. Refresh the snapshot.' })
      }
      return
    }

    if (timestampNanoseconds(event.timestamp) <= timestampNanoseconds(this.snapshot.server_time)) return
    if (!snapshotMatches(this.snapshot, event)) {
      this.buffered.push(event)
      this.beginRecovery()
      this.recoveryHandler?.()
      return
    }
    this.process(event)
  }

  private process(event: RealtimeEvent) {
    const timestamp = timestampNanoseconds(event.timestamp)
    const tickKey = `${event.round_id}:${event.type}`
    const stageNow = this.stages.get(event.round_id) ?? -1
    if (timestamp < (this.stageTimes.get(event.round_id) ?? -1n)) return
    if (event.type === 'COUNTDOWN' && stageNow >= 1) return
    if (event.type === 'MULTIPLIER_UPDATE' &&
        (stageNow >= 2 || stageNow < 1 && this.snapshot?.running?.id !== event.round_id)) return

    if (event.type === 'MULTIPLIER_UPDATE' || event.type === 'COUNTDOWN') {
      const prior = this.eventTimes.get(tickKey)
      if (prior !== undefined && timestamp <= prior) return
      this.eventTimes.set(tickKey, timestamp)
    }

    const stage = lifecycleStage[event.type]
    if (stage !== undefined) {
      const priorStage = this.stages.get(event.round_id) ?? -1
      const priorTime = this.stageTimes.get(event.round_id) ?? -1
      if (stage < priorStage || (stage === priorStage && timestamp <= priorTime)) return
      this.stages.set(event.round_id, stage)
      this.stageTimes.set(event.round_id, timestamp)
    }

    useRealtimeStore.setState(state => {
      const update: Partial<RealtimeState> = { lastEvent: Date.now() }
      if (event.type === 'ROUND_OPENED') {
        update.phaseEvent = event
        update.countdown = event.seconds_remaining ?? null
        update.countdownRoundId = event.seconds_remaining === undefined ? null : event.round_id
        update.upcomingRound = { betting_opened_at: event.timestamp, id: event.round_id, round_number: event.round_number, status: 'BETTING_OPEN' }
        update.phase = 'BETTING_OPEN'
      } else if (event.type === 'COUNTDOWN') {
        update.countdown = event.seconds_remaining
        update.countdownRoundId = event.round_id
        update.upcomingRound = { ...state.upcomingRound, id: event.round_id, round_number: event.round_number, status: 'BETTING_OPEN' }
      } else if (event.type === 'ROUND_STARTED') {
        update.phaseEvent = event
        update.multiplier = event.multiplier
        update.multiplierRoundId = event.round_id
        update.countdown = null
        update.countdownRoundId = null
        update.phase = 'RUNNING'
        update.runningRound = { ...state.upcomingRound, started_at: event.timestamp, id: event.round_id, round_number: event.round_number, status: 'RUNNING' }
        if (state.upcomingRound?.id === event.round_id) update.upcomingRound = null
      } else if (event.type === 'MULTIPLIER_UPDATE') {
        update.multiplier = event.multiplier
        update.multiplierRoundId = event.round_id
      } else if (event.type === 'ROUND_CRASHED' || event.type === 'ROUND_SETTLED') {
        update.phaseEvent = event
        if (state.countdownRoundId === event.round_id) {
          update.countdown = null
          update.countdownRoundId = null
        }
        update.phase = event.type === 'ROUND_CRASHED' ? 'CRASHED' : 'SETTLED'
        if (state.runningRound?.id === event.round_id) {
          update.runningRound = { ...state.runningRound, status: event.type === 'ROUND_CRASHED' ? 'CRASHED' : 'SETTLED' }
        }
      }

      if (event.type !== 'MULTIPLIER_UPDATE' && event.type !== 'COUNTDOWN') {
        update.activity = [event, ...state.activity].slice(0, 8)
      }
      return update
    })
    for (const listener of this.listeners) listener(event)
  }
}

export const realtimeConnection = new RealtimeConnectionManager()
