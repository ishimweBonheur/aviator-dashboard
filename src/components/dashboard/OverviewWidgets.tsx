import type { LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui/card'
import TrendChart from '@/components/dashboard/TrendChart'
import { percent } from '@/utils/formatMetric'

export function Ring({ value, caption, green = false }: { value: number; caption?: string; green?: boolean }) {
  const progress = Math.min(Math.max(value, 0), 100)
  return <div className={`relative grid aspect-square shrink-0 place-items-center ${green ? 'w-24' : 'w-36'}`}>
    <svg viewBox="0 0 100 100" className="absolute -rotate-90 fill-none" aria-hidden>
      <circle r="43" cx="50" cy="50" strokeWidth="13" className="stroke-accent"/>
      <circle r="43" cx="50" cy="50" strokeWidth="13" pathLength="100" strokeDasharray={`${progress} 100`}
        className={green ? 'stroke-success' : 'stroke-primary'}/>
    </svg>
    <div className="text-center"><strong className={green ? 'type-title' : 'text-xl'}>{percent(value)}</strong>
      {caption && <div className="type-caption">{caption}</div>}
    </div>
  </div>
}

type MetricProps = {
  label: string; value: string; current: number; previous?: number; series: number[]; icon: LucideIcon
}

export function Metric({ label, value, current, previous, series, icon: Icon }: MetricProps) {
  const change = previous ? (current - previous) / Math.abs(previous) * 100 : null
  return <Card className="overview-card relative gap-2">
    <div className="flex items-center gap-3 type-header"><Icon className="size-5 text-chart-1"/>{label}</div>
    <strong className="type-stat break-words">{value}</strong>
    <div className="flex items-end justify-between gap-2">
      <span className="text-[11px] text-muted-foreground">
        {change == null ? 'No comparison' : <>
          <b className={change >= 0 ? 'text-success-text' : 'text-link'}>{change > 0 ? '+' : ''}{percent(change)}</b> vs previous
        </>}
      </span>
      <div className="h-7 w-[34%]"><TrendChart name={label} values={series}/></div>
    </div>
  </Card>
}

export function ChartHeading({ title, icon: Icon, comparison }: { title: string; icon: LucideIcon; comparison: boolean }) {
  return <div className="flex flex-wrap items-center justify-between gap-2">
    <h3 className="flex items-center gap-2 type-title"><Icon className="size-5 text-chart-1"/>{title}</h3>
    <div className="flex items-center gap-2 text-[11px]">
      <span className="size-2 rounded-full bg-chart-1"/>Current
      {comparison && <><span className="ml-1 size-2 rounded-full bg-muted-foreground"/>Previous</>}
    </div>
  </div>
}

export function Figure({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0 flex-1 rounded-lg border bg-elevated p-2.5">
    <div className="type-caption text-muted-foreground">{label}</div>
    <strong className="mt-1 block break-words text-[13px] tabular-nums">{value}</strong>
  </div>
}
