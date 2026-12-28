const currency = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

export function money(value?: string | number) {
  return value == null ? '—' : currency.format(value as number | `${number}`)
}

export function short(value: number) {
  return compact.format(value)
}

export function percent(value: number) {
  return value.toFixed(1).replace(/\.0$/, '') + '%'
}
