
import * as React from 'react'
import {
  CalendarClock,
  CircleSlash,
  Hourglass,
  Mail,
  MailCheck,
  MailWarning,
  RotateCw,
  Trophy,
  UserRound,
  Users,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { LoginDialog } from '@/components/site/LoginDialog'
import {
  GROUP_LABEL,
  VENUES,
  courtGroup,
  courtLabel,
  dateLabel,
  getVenue,
  lotteryLabel,
  slotLabel,
  weekdayLabel,
} from '@/lib/booking-rules'
import { useDemoStore } from '@/lib/demo-store'
import type {
  EmailStatus,
  Registration,
  RegistrationStatus,
} from '@/lib/fixtures'
import { cn } from '@/lib/utils'
import { SectionHeading } from './RulesSection'

const STATUS_META: Record<
  RegistrationStatus,
  {
    label: string
    cls: string
    icon: React.ComponentType<{ className?: string }>
  }
> = {
  pending: {
    label: '等待抽籤',
    cls: 'bg-warning-soft text-[oklch(0.48_0.12_65)]',
    icon: Hourglass,
  },
  won: {
    label: '已中籤',
    cls: 'bg-success-soft text-success',
    icon: Trophy,
  },
  lost: {
    label: '未中籤',
    cls: 'bg-muted text-muted-foreground',
    icon: XCircle,
  },
  cancelled: {
    label: '已取消',
    cls: 'bg-muted text-muted-foreground/80',
    icon: CircleSlash,
  },
}

const EMAIL_META: Record<
  EmailStatus,
  {
    label: string
    icon: React.ComponentType<{ className?: string }>
    cls: string
  }
> = {
  sent: {
    label: '中籤通知已寄送',
    icon: MailCheck,
    cls: 'text-success',
  },
  queued: {
    label: '通知排隊寄送中',
    icon: Mail,
    cls: 'text-primary',
  },
  failed: {
    label: '通知寄送失敗',
    icon: MailWarning,
    cls: 'text-destructive',
  },
}

type StatusFilter = 'all' | RegistrationStatus

export function RecordsSection() {
  const { user, registrations, allRegistrations, cancelRegistration, retryEmail } = useDemoStore()

  const [loginOpen, setLoginOpen] = React.useState(false)
  const [status, setStatus] = React.useState<StatusFilter>('all')
  const [venue, setVenue] = React.useState<'all' | string>('all')
  const [date, setDate] = React.useState<'all' | string>('all')

  const dates = [...new Set(registrations.map((r) => r.slot.date))]
    .sort()
    .reverse()

  const filtered = registrations
    .filter((r) => status === 'all' || r.status === status)
    .filter((r) => venue === 'all' || r.slot.venueId === venue)
    .filter((r) => date === 'all' || r.slot.date === date)
    .sort((a, b) =>
      a.slot.date === b.slot.date
        ? a.slot.hour - b.slot.hour
        : a.slot.date < b.slot.date
          ? 1
          : -1,
    )

  const cancelledRegistrations = allRegistrations.filter((r) => r.status === 'cancelled')
  const cancelledPeople = cancelledRegistrations.reduce(
    (total, r) => total + (r.members?.length ?? 1),
    0,
  )

  const counts = {
    all: registrations.length,
    pending: registrations.filter((r) => r.status === 'pending').length,
    won: registrations.filter((r) => r.status === 'won').length,
    lost: registrations.filter((r) => r.status === 'lost').length,
    cancelled: registrations.filter((r) => r.status === 'cancelled').length,
  }

  return (
    <section
      id="records"
      className="mx-auto max-w-content px-3 pt-16 sm:px-6 sm:pt-24"
    >
      <SectionHeading
        eyebrow="My reservations"
        title="個人預約紀錄"
        description="查看已登記、等待抽籤、已中籤與未中籤的場次，以及團體成員名單與中籤 Email 通知狀態。"
      />

      {!user ? (
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed bg-card px-6 py-14 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
            <UserRound className="size-7" />
          </span>

          <div>
            <p className="text-lg font-bold">
              登入後查看你的預約紀錄
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              預約資料與帳號連結。展示模式提供測試用學生帳號。
            </p>
          </div>

          <Button
            className="rounded-full"
            size="lg"
            onClick={() => setLoginOpen(true)}
          >
            登入展示帳號
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border bg-card p-4">
              <p className="text-2xl font-bold">{cancelledRegistrations.length}</p>
              <p className="text-xs text-muted-foreground">取消預約筆數（全站）</p>
            </div>
            <div className="rounded-2xl border bg-card p-4">
              <p className="text-2xl font-bold">{cancelledPeople}</p>
              <p className="text-xs text-muted-foreground">取消涉及人數（全站）</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(['pending', 'won', 'lost', 'cancelled'] as const).map((k) => {
              const meta = STATUS_META[k]
              const Icon = meta.icon

              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={status === k}
                  onClick={() =>
                    setStatus(status === k ? 'all' : k)
                  }
                  className={cn(
                    'rounded-2xl border bg-card p-4 text-left transition-all motion-reduce:transition-none',
                    status === k
                      ? 'border-primary ring-4 ring-primary/10'
                      : 'hover:border-primary/30',
                  )}
                >
                  <span
                    className={cn(
                      'inline-flex size-8 items-center justify-center rounded-lg',
                      meta.cls,
                    )}
                  >
                    <Icon className="size-4" />
                  </span>

                  <span className="mt-2 block font-display text-3xl font-bold">
                    {counts[k]}
                  </span>

                  <span className="text-xs text-muted-foreground">
                    {meta.label}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-3 [&_[data-slot=select-trigger]]:max-w-full">
            <span className="px-2 text-sm font-semibold">篩選</span>

            <Select value={date} onValueChange={setDate}>
              <SelectTrigger
                className="w-full min-w-0 rounded-full sm:w-40"
                aria-label="依日期篩選"
              >
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">全部日期</SelectItem>
                {dates.map((d) => (
                  <SelectItem key={d} value={d}>
                    {dateLabel(d)}（{weekdayLabel(d)}）
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={venue} onValueChange={setVenue}>
              <SelectTrigger
                className="w-full min-w-0 rounded-full sm:w-36"
                aria-label="依場地篩選"
              >
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">全部場地</SelectItem>
                {VENUES.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={status}
              onValueChange={(v) => setStatus(v as StatusFilter)}
            >
              <SelectTrigger
                className="w-36 rounded-full"
                aria-label="依狀態篩選"
              >
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">
                  全部狀態（{counts.all}）
                </SelectItem>

                {(['pending', 'won', 'lost', 'cancelled'] as const).map((k) => (
                  <SelectItem key={k} value={k}>
                    {STATUS_META[k].label}（{counts[k]}）
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {(status !== 'all' || venue !== 'all' || date !== 'all') && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStatus('all')
                  setVenue('all')
                  setDate('all')
                }}
              >
                清除篩選
              </Button>
            )}
          </div>

          {filtered.length === 0 ? (
            <p className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
              沒有符合條件的紀錄。
            </p>
          ) : (
            <ul className="space-y-2.5">
              {filtered.map((r) => (
                <RecordRow
                  key={r.id}
                  r={r}
                  onCancel={() => {
                    const wasWon = r.status === 'won'
                    const warning = wasWon
                      ? '這筆預約已中籤。取消後，該筆登記的建立者將記 1 點；本學期累積 2 點即暫停預約資格。確定取消嗎？'
                      : '取消後將不再參加抽籤，確定取消嗎？'
                    if (!window.confirm(warning)) return
                    cancelRegistration(r.id)
                    toast.success(wasWon ? '已取消中籤預約' : '已取消登記', {
                      description: wasWon
                        ? '該場地將釋出供現場抽籤遞補；本筆 1 點由預約登記者承擔。'
                        : `${dateLabel(r.slot.date)} ${slotLabel(r.slot.hour)} 不再參加抽籤，相鄰時段已重新開放計算。`,
                    })
                  }}
                  onRetry={() => {
                    retryEmail(r.id)

                    toast.info('已重新排入寄送佇列', {
                      description: 'Email 服務串接後，系統會自動重試寄送。',
                    })
                  }}
                />
              ))}
            </ul>
          )}
        </div>
      )}

      <LoginDialog
        open={loginOpen}
        onOpenChange={setLoginOpen}
      />
    </section>
  )
}

function RecordRow({
  r,
  onCancel,
  onRetry,
}: {
  r: Registration
  onCancel: () => void
  onRetry: () => void
}) {
  const meta = STATUS_META[r.status]
  const Icon = meta.icon
  const g = courtGroup(r.slot.venueId, r.slot.court)

  const email = r.emailStatus
    ? EMAIL_META[r.emailStatus]
    : null

  const EmailIcon = email?.icon
  const [, m, d] = r.slot.date.split('-').map(Number)

  // 取得這筆預約自己的團體名單。
  const members = r.members ?? []

  return (
    <li
      className={cn(
        'flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center',
        r.status === 'won' && 'border-success/40',
        r.status === 'cancelled' && 'opacity-70',
      )}
    >
      <div className="flex items-center gap-4 sm:w-64">
        <div className="flex w-14 flex-col items-center rounded-xl bg-secondary py-1.5 text-secondary-foreground">
          <span className="text-[10px]">
            {weekdayLabel(r.slot.date)}
          </span>

          <span className="font-display text-xl leading-none font-bold">
            {m}/{d}
          </span>
        </div>

        <div>
          <p className="font-display text-xl font-bold">
            {slotLabel(r.slot.hour)}
          </p>

          <p className="text-sm text-muted-foreground">
            {getVenue(r.slot.venueId).name}・{r.status === 'won' ? `${courtLabel(r.slot.court)} 場` : '中籤後分配球場'}
          </p>
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-2 text-xs text-muted-foreground">
        <p className="flex items-center gap-1.5">
          <CalendarClock className="size-3.5" aria-hidden />
          {GROUP_LABEL[g]}・抽籤 {lotteryLabel(r.slot.date, r.slot.hour, g)}
        </p>

        <p>登記時間 {r.createdAt}</p>

        {email && EmailIcon && (
          <p className={cn('flex items-center gap-1.5 font-medium', email.cls)}>
            <EmailIcon className="size-3.5" aria-hidden />
            {email.label}
            {r.emailError && (
              <span className="font-normal text-muted-foreground">
                ・{r.emailError}
              </span>
            )}
          </p>
        )}

        {/* 團體成員名單 */}
        <div className="rounded-xl bg-secondary/50 p-3">
          <p className="mb-2 flex items-center gap-1.5 font-semibold text-foreground">
            <Users className="size-3.5" />
            團體名單（{members.length} 人）
          </p>

          {members.length > 0 ? (
            <div className="grid gap-1.5 sm:grid-cols-2">
              {members.map((member, index) => (
                <p
                  key={`${member.studentId}-${index}`}
                  className="break-all"
                >
                  成員 {index + 1}：{member.name}（{member.studentId}）
                </p>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">
              此筆紀錄尚無團體名單資料。
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold',
            meta.cls,
          )}
        >
          <Icon className="size-3.5" />
          {meta.label}
        </span>

        {(r.status === 'pending' || r.status === 'won') && (
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={onCancel}
          >
            {r.status === 'won' ? '取消中籤預約' : '取消登記'}
          </Button>
        )}

        {r.emailStatus === 'failed' && (
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={onRetry}
          >
            <RotateCw />
            重試寄送
          </Button>
        )}
      </div>
    </li>
  )
}
