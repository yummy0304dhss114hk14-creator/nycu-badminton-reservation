import * as React from 'react'

import {
  HOURS,
  findClosure,
  courtLabel,
  hourLabel,
  slotKey,
  poolSlotKey,
  type Venue,
} from '@/lib/booking-rules'
import { useDemoStore } from '@/lib/demo-store'
import { buildLotteryRounds, type LotteryRound } from '@/lib/fixtures'
import { cn } from '@/lib/utils'

export function useLotteryRounds(date: string): LotteryRound[] {
  const { now, closures, allRegistrations } = useDemoStore()
  return React.useMemo(() => {
    if (!now) return []
    const rounds = buildLotteryRounds(date, now, (s) => !!findClosure(closures, s))
    return rounds.map((round) => {
      const entries = allRegistrations.filter(
        (registration) =>
          registration.slot.date === date &&
          poolSlotKey(registration.slot) === round.key &&
          registration.status !== 'cancelled',
      )
      if (entries.length === 0) return round
      const winner = entries.find((entry) => entry.status === 'won')
      const pending = entries.some((entry) => entry.status === 'pending')
      return {
        ...round,
        applicants: entries.reduce((total, entry) => total + (entry.members?.length ?? 1), 0),
        drawn: !pending,
        winner: winner?.members?.[0]?.name,
        emailStatus: winner?.emailStatus,
        entries,
      }
    })
  }, [date, now, closures, allRegistrations])
}

export function UsageGrid({ venue, date }: { venue: Venue; date: string }) {
  const { closures } = useDemoStore()
  const rounds = useLotteryRounds(date)
  const byKey = new Map(rounds.map((r) => [r.key, r]))

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-separate border-spacing-1 text-[11px]">
        <thead>
          <tr>
            <th className="w-20 text-left font-medium text-muted-foreground">球場</th>
            {HOURS.map((h) => (
              <th key={h} className="font-medium text-muted-foreground">
                {String(h).padStart(2, '0')}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {venue.courts.map((c) => (
            <tr key={c.number}>
              <th className="text-left font-semibold whitespace-nowrap">
                {courtLabel(c.number)} 場
                <span
                  className={cn(
                    'ml-1 rounded px-1 text-[10px] font-medium',
                    c.group === 'advance' ? 'bg-primary/10 text-primary' : 'bg-sky/20 text-[oklch(0.42_0.12_235)]',
                  )}
                >
                  {c.group === 'advance' ? '提前' : '即時'}
                </span>
              </th>
              {HOURS.map((h) => {
                const slot = { venueId: venue.id, court: c.number, date, hour: h }
                const closure = findClosure(closures, slot)
                const round = byKey.get(poolSlotKey(slot))
                const assigned = round?.entries?.find((entry) => entry.status === 'won' && entry.slot.court === c.number)
                const title = closure
                  ? `${hourLabel(h)} 封場`
                  : assigned
                    ? `${hourLabel(h)} 已分配 ${courtLabel(c.number)} 場`
                    : round?.drawn
                      ? `${hourLabel(h)} 已抽籤・此球場未分配`
                    : `${hourLabel(h)} 待抽籤・已登記 ${round?.applicants ?? 0} 人`
                return (
                  <td
                    key={h}
                    title={title}
                    className={cn(
                      'h-8 rounded-md text-center font-semibold',
                      closure &&
                        'bg-[repeating-linear-gradient(135deg,var(--muted)_0_4px,oklch(0.86_0.01_250)_4px_8px)] text-muted-foreground',
                      !closure && round?.drawn && 'bg-primary text-primary-foreground',
                      !closure && round && !round.drawn && 'bg-sky/25 text-[oklch(0.38_0.12_240)]',
                    )}
                  >
                    {closure ? '' : assigned ? '✓' : round?.drawn ? '—' : round?.applicants}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-primary" /> 已抽籤（已分配）
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-sky/25" /> 待抽籤（數字＝登記人數）
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-[repeating-linear-gradient(135deg,var(--muted)_0_2px,oklch(0.8_0.01_250)_2px_4px)]" />
          封場
        </span>
      </div>
    </div>
  )
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn('min-w-0 rounded-3xl border bg-card p-3 shadow-sm sm:p-6', className)}>
      <div className="mb-4 flex min-w-0 flex-col items-start justify-between gap-3 sm:flex-row sm:flex-wrap">
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          {description && <p className="mt-0.5 break-words text-xs leading-relaxed text-muted-foreground sm:text-sm">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
