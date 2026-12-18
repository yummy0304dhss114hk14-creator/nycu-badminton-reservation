import * as React from 'react'
import {
  CheckCircle2,
  CircleDashed,
  Mail,
  MailCheck,
  MailWarning,
  SkipForward,
  Trophy,
  Users,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  GROUP_LABEL,
  GROUP_SHORT,
  addDays,
  dateLabel,
  courtLabel,
  getVenue,
  lotteryLabel,
  slotLabel,
  weekdayLabel,
  type VenueId,
} from '@/lib/booking-rules'
import { useDemoStore } from '@/lib/demo-store'
import {
  buildLotteryLogs,
  demoMaskedName,
  stableHash,
  type EmailStatus,
  type LotteryRound,
} from '@/lib/fixtures'
import { cn } from '@/lib/utils'
import { Panel, useLotteryRounds } from './shared'

const EMAIL: Record<EmailStatus, { label: string; cls: string; icon: React.ComponentType<{ className?: string }> }> = {
  sent: { label: '已寄送', cls: 'text-success', icon: MailCheck },
  queued: { label: '排隊中', cls: 'text-primary', icon: Mail },
  failed: { label: '寄送失敗', cls: 'text-destructive', icon: MailWarning },
}

export function LotteryAdmin() {
  const { now } = useDemoStore()
  const [offset, setOffset] = React.useState(0)
  const [state, setState] = React.useState<'pending' | 'drawn' | 'all'>('pending')
  const [venue, setVenue] = React.useState<'all' | VenueId>('all')
  const [limit, setLimit] = React.useState(24)
  const [detail, setDetail] = React.useState<LotteryRound | null>(null)

  const date = addDays(now!.date, offset)
  const rounds = useLotteryRounds(date)
  const logs = React.useMemo(() => buildLotteryLogs(now!), [now])
  const list = rounds
    .filter((r) => state === 'all' || (state === 'drawn' ? r.drawn : !r.drawn))
    .filter((r) => venue === 'all' || r.slot.venueId === venue)
    .sort((a, b) => a.slot.hour - b.slot.hour || a.slot.venueId.localeCompare(b.slot.venueId) || a.slot.court - b.slot.court)

  const mail = {
    sent: rounds.filter((r) => r.emailStatus === 'sent').length,
    queued: rounds.filter((r) => r.emailStatus === 'queued').length,
    failed: rounds.filter((r) => r.emailStatus === 'failed').length,
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {(Object.keys(mail) as EmailStatus[]).map((k) => {
          const m = EMAIL[k]
          return (
            <div key={k} className="flex items-center gap-4 rounded-2xl border bg-card p-4 shadow-sm">
              <span className={cn('flex size-11 items-center justify-center rounded-xl bg-muted', m.cls)}>
                <m.icon className="size-5" />
              </span>
              <div>
                <p className="text-xs text-muted-foreground">中籤通知・{m.label}</p>
                <p className="font-display text-3xl font-bold">{mail[k]}</p>
              </div>
            </div>
          )
        })}
      </div>

      <Panel
        title="抽籤場次"
        description="依球館、抽籤組別、日期及時段建立抽籤池；中籤後由系統分配實際球場。點選「參加者」查看登記名單與結果。"
      >
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {[-1, 0, 1].map((o) => (
            <Button
              key={o}
              size="sm"
              variant={offset === o ? 'default' : 'outline'}
              className="rounded-full"
              onClick={() => {
                setOffset(o)
                setLimit(24)
              }}
            >
              {o === -1 ? '昨天' : o === 0 ? '今天' : '明天'}・{dateLabel(addDays(now!.date, o))}
            </Button>
          ))}
          <span className="mx-1 hidden h-6 w-px bg-border sm:block" />
          {(
            [
              ['pending', '尚未抽籤'],
              ['drawn', '已抽籤'],
              ['all', '全部'],
            ] as const
          ).map(([k, l]) => (
            <Button
              key={k}
              size="sm"
              variant={state === k ? 'secondary' : 'ghost'}
              className="rounded-full"
              onClick={() => setState(k)}
            >
              {l}（{rounds.filter((r) => k === 'all' || (k === 'drawn' ? r.drawn : !r.drawn)).length}）
            </Button>
          ))}
          <span className="mx-1 hidden h-6 w-px bg-border sm:block" />
          {(['all', 'gym', 'east'] as const).map((v) => (
            <Button
              key={v}
              size="sm"
              variant={venue === v ? 'secondary' : 'ghost'}
              className="rounded-full"
              onClick={() => setVenue(v)}
            >
              {v === 'all' ? '全部場地' : getVenue(v).name}
            </Button>
          ))}
        </div>

        {list.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
            {state === 'pending' ? '此日所有場次皆已完成抽籤。' : '沒有符合條件的場次。'}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border">
            <table className="w-full min-w-[860px] text-sm">
              <thead className="bg-muted text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">場次</th>
                  <th className="px-4 py-2.5 text-left font-medium">組別</th>
                  <th className="px-4 py-2.5 text-left font-medium">抽籤時間</th>
                  <th className="px-4 py-2.5 text-right font-medium">參加人數</th>
                  <th className="px-4 py-2.5 text-left font-medium">狀態</th>
                  <th className="px-4 py-2.5 text-left font-medium">中籤者</th>
                  <th className="px-4 py-2.5 text-left font-medium">Email</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {list.slice(0, limit).map((r) => {
                  const m = r.emailStatus ? EMAIL[r.emailStatus] : null
                  return (
                    <tr key={r.key} className="border-t">
                      <td className="px-4 py-2.5">
                        <span className="font-display text-base font-bold">{slotLabel(r.slot.hour)}</span>
                        <span className="block text-xs text-muted-foreground">
                          {getVenue(r.slot.venueId).name}・抽籤後分配球場
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-xs font-semibold',
                            r.group === 'advance' ? 'bg-primary/10 text-primary' : 'bg-sky/20 text-[oklch(0.42_0.12_235)]',
                          )}
                        >
                          {GROUP_SHORT[r.group]}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">
                        {lotteryLabel(r.slot.date, r.slot.hour, r.group)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold">{r.applicants}</td>
                      <td className="px-4 py-2.5">
                        {r.drawn ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
                            <CheckCircle2 className="size-3.5" /> 已抽籤
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[oklch(0.5_0.12_65)]">
                            <CircleDashed className="size-3.5" /> 待抽籤
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">{r.entries?.filter((entry) => entry.status === 'won').map((entry) => `${entry.members?.[0]?.name ?? r.winner ?? '中籤者'}（${courtLabel(entry.slot.court)} 場）`).join('、') || r.winner || '—'}</td>
                      <td className="px-4 py-2.5">
                        {m ? (
                          <span className={cn('inline-flex items-center gap-1 text-xs font-medium', m.cls)}>
                            <m.icon className="size-3.5" /> {m.label}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Button size="sm" variant="outline" className="rounded-full" onClick={() => setDetail(r)}>
                          <Users /> 參加者
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {list.length > limit && (
          <div className="mt-4 text-center">
            <Button variant="outline" className="rounded-full" onClick={() => setLimit((l) => l + 48)}>
              顯示更多（尚有 {list.length - limit} 場次）
            </Button>
          </div>
        )}
      </Panel>

      <Panel title="抽籤執行紀錄" description="每次抽籤皆留存紀錄；已有結果的場次再次觸發時會略過，避免重複中籤或覆蓋結果。">
        <ol className="relative space-y-3 border-l-2 border-border pl-5">
          {logs.map((l) => (
            <li key={l.id} className="relative">
              <span
                className={cn(
                  'absolute top-1.5 -left-[27px] flex size-3 rounded-full ring-4 ring-card',
                  l.result === 'success' ? 'bg-success' : 'bg-muted-foreground/50',
                )}
              />
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-mono text-xs text-muted-foreground">{l.at}</span>
                <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">
                  {GROUP_LABEL[l.group]}
                </span>
                {l.result === 'skipped' && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                    <SkipForward className="size-3" /> 已略過
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm font-medium">{l.scope}</p>
              <p className="text-xs text-muted-foreground">
                {l.result === 'success' &&
                  `${l.rounds} 場次・${l.applicants} 人次參加・${l.winners} 人中籤・${l.excluded} 筆違反間隔規則剔除｜`}
                {l.message}
              </p>
            </li>
          ))}
        </ol>
      </Panel>

      <ParticipantsDialog round={detail} onClose={() => setDetail(null)} />
    </div>
  )
}

function ParticipantsDialog({ round, onClose }: { round: LotteryRound | null; onClose: () => void }) {
  if (!round) return null
  const people = round.entries?.length
    ? round.entries.flatMap((entry) =>
        (entry.members ?? []).map((member, index) => ({
          id: `${entry.id}-${index}`,
          name: member.name,
          studentId: member.studentId,
          result: entry.status,
        })),
      )
    : Array.from({ length: round.applicants }, (_, i) => {
        const seed = `${round.key}#${i}`
        const name = i === 0 && round.winner ? round.winner : demoMaskedName(seed)
        return {
          id: seed,
          name,
          studentId: `11${Math.floor(stableHash(seed) * 9)}5${String(Math.floor(stableHash(seed + 's') * 99999)).padStart(5, '0')}`.replace(/(\d{3})\d{3}/, '$1***'),
          result: !round.drawn ? 'pending' : i === 0 && round.winner ? 'won' : i === 1 && round.excluded ? 'excluded' : 'lost',
        }
      })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {getVenue(round.slot.venueId).name}・{slotLabel(round.slot.hour)}
          </DialogTitle>
          <DialogDescription>
            {dateLabel(round.slot.date)}（{weekdayLabel(round.slot.date)}）・{GROUP_LABEL[round.group]}・抽籤{' '}
            {lotteryLabel(round.slot.date, round.slot.hour, round.group)}
          </DialogDescription>
        </DialogHeader>
        <p className="rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
          {round.entries?.length ? '以下為實際登記名單與抽籤結果。' : '以下為展示用模擬名單；正式系統應以伺服器端安全亂數執行抽籤。'}
        </p>
        {round.entries?.[0]?.contactEmail && (
          <p className="rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
            中籤通知信箱：{round.entries.find((entry) => entry.status === 'won')?.contactEmail ?? round.entries[0].contactEmail}
          </p>
        )}
        <ul className="divide-y rounded-2xl border">
          {people.map((p) => (
            <li key={p.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span>
                <span className="font-medium">{p.name}</span>
                <span className="ml-2 font-mono text-xs text-muted-foreground">{p.studentId}</span>
              </span>
              {p.result === 'won' && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
                  <Trophy className="size-3.5" /> 中籤
                </span>
              )}
              {p.result === 'lost' && <span className="text-xs text-muted-foreground">未中籤</span>}
              {p.result === 'excluded' && <span className="text-xs text-destructive">違反間隔・剔除</span>}
              {p.result === 'pending' && <span className="text-xs text-[oklch(0.5_0.12_65)]">等待抽籤</span>}
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
