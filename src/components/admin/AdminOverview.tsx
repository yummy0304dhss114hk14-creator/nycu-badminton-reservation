import * as React from 'react'
import {
  CalendarOff,
  CheckCircle2,
  Hourglass,
  LandPlot,
  Trophy,
  Users,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  CLOSURE_REASON_LABEL,
  HOURS,
  VENUES,
  addDays,
  dateLabel,
  courtLabel,
  findClosure,
  weekdayLabel,
} from '@/lib/booking-rules'
import { useDemoStore } from '@/lib/demo-store'
import { cn } from '@/lib/utils'
import { Panel, UsageGrid, useLotteryRounds } from './shared'

export function AdminOverview({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const { now, closures } = useDemoStore()
  const [offset, setOffset] = React.useState(0)
  const date = addDays(now!.date, offset)
  const rounds = useLotteryRounds(date)

  const drawn = rounds.filter((r) => r.drawn)
  const applicants = rounds.reduce((n, r) => n + r.applicants, 0)
  const closedSlots = VENUES.flatMap((v) =>
    v.courts.flatMap((c) =>
      HOURS.filter((h) => findClosure(closures, { venueId: v.id, court: c.number, date, hour: h })),
    ),
  ).length
  const todaysClosures = closures.filter((c) =>
    VENUES.find((v) => v.id === c.venueId)!.courts.some((ct) =>
      HOURS.some((h) => findClosure([c], { venueId: c.venueId, court: ct.number, date, hour: h })),
    ),
  )

  const kpis = [
    { label: '場地總數', value: '11', unit: '面', sub: '2 個場地・提前 6／即時 5', icon: LandPlot },
    { label: '當日登記人數', value: applicants, unit: '人次', sub: `${rounds.length} 個開放場次`, icon: Users },
    { label: '抽籤完成數量', value: drawn.length, unit: '場次', sub: `共 ${rounds.length} 場次`, icon: CheckCircle2 },
    { label: '中籤人數', value: drawn.filter((r) => r.winner).length, unit: '人', sub: '每場次一位登記人', icon: Trophy },
    { label: '尚未抽籤場次', value: rounds.length - drawn.length, unit: '場次', sub: '即時組依開場前 30 分鐘', icon: Hourglass },
    { label: '封場時段', value: closedSlots, unit: '面・時', sub: `${todaysClosures.length} 筆封場設定`, icon: CalendarOff },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {[0, 1].map((o) => (
          <Button
            key={o}
            variant={offset === o ? 'default' : 'outline'}
            className="rounded-full"
            onClick={() => setOffset(o)}
          >
            {o === 0 ? '今天' : '明天'}・{dateLabel(addDays(now!.date, o))}（{weekdayLabel(addDays(now!.date, o))}）
          </Button>
        ))}
        <span className="text-xs text-muted-foreground">展示資料依目前時間（台北）即時計算</span>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k, i) => (
          <div
            key={k.label}
            className={cn(
              'rounded-2xl border bg-card p-4 shadow-sm',
              i === 0 && 'bg-gradient-to-br from-primary to-navy text-primary-foreground',
            )}
          >
            <k.icon className={cn('size-5', i === 0 ? 'text-sky' : 'text-primary')} />
            <p className={cn('mt-3 text-xs', i === 0 ? 'text-white/70' : 'text-muted-foreground')}>{k.label}</p>
            <p className="font-display text-3xl font-bold">
              {k.value}
              <span className="ml-1 text-sm font-medium opacity-60">{k.unit}</span>
            </p>
            <p className={cn('text-[11px]', i === 0 ? 'text-white/60' : 'text-muted-foreground')}>{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Panel title="場地使用狀況" description={`${dateLabel(date)}・各球場各時段抽籤與封場狀態`}>
          <div className="space-y-6">
            {VENUES.map((v) => (
              <div key={v.id}>
                <h3 className="mb-2 text-sm font-semibold">{v.name}</h3>
                <UsageGrid venue={v} date={date} />
              </div>
            ))}
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel
            title="當日封場"
            action={
              <Button size="sm" variant="outline" className="rounded-full" onClick={() => onNavigate('closures')}>
                管理
              </Button>
            }
          >
            {todaysClosures.length === 0 ? (
              <p className="text-sm text-muted-foreground">此日無封場設定。</p>
            ) : (
              <ul className="space-y-2">
                {todaysClosures.map((c) => (
                  <li key={c.id} className="rounded-xl bg-muted/70 px-3 py-2 text-sm">
                    <p className="font-semibold">
                      {CLOSURE_REASON_LABEL[c.reason]}
                      <span className="ml-1 font-normal text-muted-foreground">{c.note}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {VENUES.find((v) => v.id === c.venueId)?.name}・
                      {c.courts.length ? `${c.courts.map(courtLabel).join('、')} 面` : '全場'}・
                      {String(c.startHour).padStart(2, '0')}:00–{String(c.endHour).padStart(2, '0')}:00
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel
            title="抽籤排程"
            action={
              <Button size="sm" variant="outline" className="rounded-full" onClick={() => onNavigate('lottery')}>
                查看
              </Button>
            }
          >
            <ul className="space-y-3 text-sm">
              <li className="flex justify-between gap-2">
                <span className="text-muted-foreground">提前一天抽籤組</span>
                <span className="font-semibold">每日 00:00</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-muted-foreground">當天即時抽籤組</span>
                <span className="font-semibold">每場次前 30 分鐘</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-muted-foreground">自動排程</span>
                <span className="rounded-full bg-warning-soft px-2 text-xs font-semibold text-[oklch(0.48_0.12_65)]">
                  尚未串接
                </span>
              </li>
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  )
}
