import type { Bet } from '@/schemas/betting.schema'

export function minorUnits(raw: string) {
  const [whole, fraction = ''] = raw.split('.')
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2,'0'))
}

export function rwf(value: bigint | string) {
  const units = typeof value === 'string' ? minorUnits(value) : value
  return 'RWF ' + (units / 100n).toLocaleString('en-US') + '.' + String(units % 100n).padStart(2,'0')
}

export function summarize(rows: Bet[]) {
  const days = new Map<string,{ count: number; stakes: bigint; payouts: bigint }>()
  let stakes = 0n
  let payouts = 0n
  for (const row of rows) {
    const day = new Date(row.placed_at).toISOString().slice(0,10)
    const bucket = days.get(day) ?? { count: 0, stakes: 0n, payouts: 0n }
    const stake = minorUnits(row.amount)
    bucket.count++
    bucket.stakes += stake
    stakes += stake
    if (row.payout !== undefined) {
      const payout = minorUnits(row.payout)
      bucket.payouts += payout
      payouts += payout
    }
    days.set(day,bucket)
  }
  return { stakes, payouts, daily: Array.from(days).sort(([a],[b]) => a.localeCompare(b)) }
}

export function statusLabel(status: Bet['status']) {
  return { ACTIVE: 'Active', CANCELLED: 'Cancelled', LOST: 'Lost', CASHED_OUT: 'Cashed out' }[status]
}

