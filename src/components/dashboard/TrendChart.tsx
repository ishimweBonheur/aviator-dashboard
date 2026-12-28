import { useId } from 'react'
import { short } from '@/utils/formatMetric'

type Props = {
  values: number[]
  previous?: number[]
  labels?: string[]
  name: string
}

export default function TrendChart({ values, previous = [], labels, name }: Props) {
  const id = useId()
  const min = labels ? Math.min(0, ...values, ...previous) : Math.min(...values) - Math.max(0.01, (Math.max(...values) - Math.min(...values)) * .15)
  const max = labels ? Math.max(0, ...values, ...previous) || (min < 0 ? 0 : 1) : Math.max(...values)
  const x = (i: number) => i * 500 / (values.length - 1)
  const y = (n: number) => 180 * (max - n) / (max - min)
  const path = (points: number[]) => points.map((value, i) => {
    if (!i) return 'M0 ' + y(value)
    const offset = (x(i) - x(i-1)) * .35
    return `C${x(i-1)+offset} ${y(points[i-1])} ${x(i)-offset} ${y(value)} ${x(i)} ${y(value)}`
  }).join(' ')
  const line = path(values)
  const plot = <svg viewBox="0 0 500 180" preserveAspectRatio="none" className="h-full w-full overflow-visible text-chart-1"
    role="img" aria-label={name}>
    <defs><linearGradient id={id} x2="0" y2="1">
      <stop stopColor="currentColor" stopOpacity=".46"/><stop offset="1" stopColor="currentColor" stopOpacity=".04"/>
    </linearGradient></defs>
    {labels && <g className="stroke-border">
      {[0,45,90,135,180].map(d => <line key={d} y1={d} y2={d} x2="500" vectorEffect="non-scaling-stroke"/>)}
      {values.map((_,i) => <line key={i} x1={x(i)} x2={x(i)} y2="180" strokeDasharray="3 4" vectorEffect="non-scaling-stroke"/>)}
    </g>}
    <path d={line + ' L500 180 H0 Z'} fill={`url(#${id})`}/>
    {previous.length > 0 && <path d={path(previous)} fill="none" className="stroke-muted-foreground" strokeWidth="1.8" strokeDasharray="5 5" vectorEffect="non-scaling-stroke"/>}
    <path d={line} fill="none" stroke="currentColor" strokeWidth={labels ? 2.5 : 1.8} vectorEffect="non-scaling-stroke"/>
    {labels && values.map((value,i) => <g key={i}>
      <circle cx={x(i)} cy={y(value)} r={values.length > 14 ? 2 : 4} className="fill-card" stroke="currentColor" strokeWidth="2"/>
      <rect x={x(i)-250/(values.length-1)} width={500/(values.length-1)} height="180" fill="transparent">
        <title>{labels[i]} · {value.toLocaleString('en-US')}{previous.length ? ' · Previous ' + previous[i].toLocaleString('en-US') : ''}</title>
      </rect>
    </g>)}
  </svg>
  if (!labels) return plot
  return <div className="flex min-h-36 min-w-0 flex-1 gap-3 pt-3 text-[11px] tabular-nums text-muted-foreground">
    <div className="flex flex-col justify-between pb-5">
      {[0,1,2,3,4].map(i => <span key={i}>{short(max-(max-min)*i/4)}</span>)}
    </div>
    <div className="flex min-w-0 flex-1 flex-col pt-2 pr-1">
      <div className="relative flex-1"><div className="absolute inset-0">{plot}</div></div>
      <div className="mt-2 flex justify-between">
        {[0,1,2,3,4].map(i => <span key={i}>{labels[Math.round(i*(labels.length-1)/4)]}</span>)}
      </div>
    </div>
  </div>
}
