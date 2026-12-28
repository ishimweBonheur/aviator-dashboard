import { z } from 'zod'
import { http } from '@/services/api/http.service'

const amount = z.union([z.number(), z.string().regex(/^-?\d+(\.\d+)?$/)])
const daily = z.object({
  day: z.string(), wagered: amount, payouts: amount, ggr: amount, bet_count: z.number(), active_players: z.number(),
})
const analytics = z.object({
  total_wagered: amount, total_payouts: amount, ggr: amount, house_margin_percent: amount,
  rtp_percent: amount, active_players: z.number(), bet_count: z.number(), deposits: amount, withdrawals: amount,
  daily: z.array(daily).nullable(),
})
const overview = z.object({
  total_users: z.number(), active_users: z.number(), active_bets: z.number(),
  total_bets: z.number().optional(), pending_deposits: z.number().optional(), pending_withdrawals: z.number().optional(),
})
const transactions = z.object({
  items: z.array(z.object({
    id: z.number(), user_id: z.number(), amount, type: z.string(), created_at: z.string(),
  })).nullable(),
})
const dayMs = 86400000
export function period(end: number, days: number) {
  return Array.from({ length: days }, (_, i) => new Date(end - (days-i)*dayMs).toISOString().slice(0,10))
}

export async function readPeriod(end: number, days: number, signal: AbortSignal) {
  const params = { from: new Date(end-days*dayMs).toISOString(), to: new Date(end).toISOString() }
  const { data } = await http.get('/api/admin/analytics', { params, signal })
  const parsed = analytics.parse(data)
  const byDate = new Map(parsed.daily?.map(item => [item.day.slice(0,10), item]))
  const series = period(end, days).map(date => {
    const value = byDate.get(date)
    const wagered = Number(value?.wagered ?? 0)
    return {
      wagered, payouts: Number(value?.payouts ?? 0), revenue: Number(value?.ggr ?? 0),
      players: value?.active_players ?? 0, bets: value?.bet_count ?? 0,
      margin: wagered ? Number(value?.ggr) / wagered * 100 : 0,
    }
  })
  return { ...parsed, series }
}

export async function readOverview({ signal }: { signal: AbortSignal }) {
  return overview.parse((await http.get('/api/admin/overview', { signal })).data)
}

export async function readRecent({ signal }: { signal: AbortSignal }) {
  return transactions.parse((await http.get('/api/admin/wallet-transactions', {
    signal, params: { page: 1, page_size: 3 },
  })).data).items?.slice(0, 3) ?? []
}

export async function readPending({ signal }: { signal: AbortSignal }) {
  const response = await http.get('/api/admin/payments/summary', { signal })
  return z.object({ deposits: z.number(), withdrawals: z.number() }).parse(response.data)
}
