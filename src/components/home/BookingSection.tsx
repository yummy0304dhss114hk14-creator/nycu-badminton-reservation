import * as React from 'react'
import {
  AlertTriangle,
  CalendarDays,
  Check,
  CheckCircle2,
  Info,
  Loader2,
  Lock,
  Send,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { track } from '@/lib/analytics'
import {
  BOOKING_WINDOW_DAYS,
  GROUP_LABEL,
  GROUP_SHORT,
  HOURS,
  MAX_SLOTS_PER_DAY,
  VENUES,
  addDays,
  courtGroup,
  courtLabel,
  dateLabel,
  getVenue,
  hourLabel,
  lotteryLabel,
  minutesLabel,
  lotteryAt,
  slotKey,
  slotLabel,
  validateRegistration,
  violatesGap,
  weekdayLabel,
  type LotteryGroup,
  type SlotRef,
  type VenueId,
} from '@/lib/booking-rules'
import { useDemoStore } from '@/lib/demo-store'
import {
  demoApplicantCount,
  type GroupMember,
} from '@/lib/fixtures'
import { occupiedSlots, slotState, type SlotContext, type SlotStatus } from '@/lib/slot-state'
import { cn } from '@/lib/utils'
import { LoginDialog } from '@/components/site/LoginDialog'
import { SectionHeading } from './RulesSection'

type MembersBySlot = Record<string, GroupMember[]>
export function BookingSection({
  venueId,
  onVenueChange,
}: {
  venueId: VenueId
  onVenueChange: (id: VenueId) => void
}) {
  const store = useDemoStore()
  const {
  now,
  user,
  registrations,
  allRegistrations,
  closures,
} = store
  const [date, setDate] = React.useState<string | null>(null)
  const [court, setCourt] = React.useState<Record<VenueId, number>>({ gym: 1, east: 1 })
  const [selected, setSelected] = React.useState<SlotRef[]>([])
  const [membersBySlot, setMembersBySlot] = React.useState<MembersBySlot>({})
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const [loginOpen, setLoginOpen] = React.useState(false)

  // Default to tomorrow (advance group still open); today if only same-day is relevant.
  React.useEffect(() => {
    if (now && !date) setDate(addDays(now.date, 1))
  }, [now, date])

  // 每個新選取的時段，預設建立兩人名單。
  React.useEffect(() => {
    setMembersBySlot((prev) => {
      const next = { ...prev }
      const selectedKeys = new Set(selected.map(slotKey))

      selected.forEach((slot) => {
        const key = slotKey(slot)

        if (!next[key]) {
          next[key] = [
            { studentId: user?.studentId ?? '', name: user?.name ?? '' },
            { studentId: '', name: '' },
          ]
        }
      })

      // 移除已取消選取時段的名單。
      Object.keys(next).forEach((key) => {
        if (!selectedKeys.has(key)) delete next[key]
      })

      return next
    })
  }, [selected, user])

  if (!now || !date) {
    return (
      <section id="booking" className="relative mt-16 scroll-mt-24 sm:mt-24">
        <div className="mx-auto max-w-content px-3 pt-12 sm:px-6 sm:pt-16">
          <div className="mb-8 space-y-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-9 w-40" />
            <Skeleton className="h-5 w-full max-w-2xl" />
          </div>
          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <div className="space-y-8">
              {[1, 2, 3, 4].map((step) => (
                <div key={step} className="space-y-3">
                  <Skeleton className="h-7 w-36" />
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {Array.from({ length: step === 4 ? 10 : 4 }, (_, i) => (
                      <Skeleton key={i} className="h-16 rounded-2xl" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <Skeleton className="h-96 rounded-3xl" />
          </div>
        </div>
      </section>
    )
  }

  const venue = getVenue(venueId)
  const activeCourt = court[venueId]
  const group = courtGroup(venueId, activeCourt)
 const ctx: SlotContext = {
  now,
  selected,
  registrations,
  allRegistrations,
  closures,
  userStudentId: user?.studentId,
}

  const toggle = (slot: SlotRef) => {
    const state = slotState(slot, ctx)
    if (!state.selectable) {
      toast.info(state.label, { description: state.reason })
      return
    }
    if (state.status === 'selected') {
      setSelected((prev) => prev.filter((s) => slotKey(s) !== slotKey(slot)))
    } else {
      setSelected((prev) => [...prev, slot])
      track('select_slot', { venue: slot.venueId, court: slot.court, hour: slot.hour })
    }
  }

  const openConfirm = () => {
    track('begin_registration', { count: selected.length })
    if (!user) {
      setLoginOpen(true)
      return
    }
    setConfirmOpen(true)
  }

  return (
    <section id="booking" className="relative mt-24 scroll-mt-24">
      <div className="court-lines absolute inset-x-0 top-0 -z-10 h-72 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div className="mx-auto max-w-content px-4 pt-16 sm:px-6">
        <SectionHeading
          eyebrow="Reserve a court"
          title="預約場地"
          description="選擇場地、日期與球場後點選時段。選取後相鄰時段會立即鎖定，並跨綜合球館與東區羽球場同步計算。"
        />

        {/* Step 1: venue */}
        <Step n={1} title="選擇場地">
          <div className="grid gap-3 sm:grid-cols-2">
            {VENUES.map((v) => {
              const active = v.id === venueId
              const count = selected.filter((s) => s.venueId === v.id).length
              return (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    onVenueChange(v.id)
                    track('select_venue', { venue: v.id, from: 'booking' })
                  }}
                  className={cn(
                    'flex items-center justify-between rounded-2xl border-2 px-5 py-4 text-left transition-all motion-reduce:transition-none',
                    active
                      ? 'border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/20'
                      : 'border-border bg-card hover:border-primary/40',
                  )}
                >
                  <span>
                    <span className="block text-lg font-bold">{v.name}</span>
                    <span
                      className={cn(
                        'text-xs',
                        active ? 'text-primary-foreground/75' : 'text-muted-foreground',
                      )}
                    >
                      {v.courts.length} 個球場・提前組 {v.courts.filter((c) => c.group === 'advance').length}・即時組{' '}
                      {v.courts.filter((c) => c.group === 'sameday').length}
                    </span>
                  </span>
                  {count > 0 && (
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-1 text-xs font-semibold',
                        active ? 'bg-white/20' : 'bg-primary/10 text-primary',
                      )}
                    >
                      已選 {count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </Step>

        {/* Step 2: date */}
        <Step n={2} title="選擇日期">
          <DateStrip
            today={now.date}
            value={date}
            selected={selected}
            onChange={(d) => {
              setDate(d)
              track('select_date', { date: d })
            }}
          />
        </Step>

        <div className="mt-2 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div>
            {/* Step 3: court */}
            <Step n={3} title="選擇球場">
              <div className="grid gap-3 sm:grid-cols-2">
                {(['advance', 'sameday'] as LotteryGroup[]).map((g) => (
                  <div
                    key={g}
                    className={cn(
                      'rounded-2xl border p-3',
                      g === 'advance' ? 'bg-primary/[0.03]' : 'bg-sky/[0.06]',
                    )}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2 px-1">
                      <span className="text-sm font-semibold">{GROUP_LABEL[g]}</span>
                      <span className="text-[11px] text-muted-foreground">
                        {g === 'advance' ? '使用日 00:00 抽籤' : '開場前 30 分鐘抽籤'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {venue.courts
                        .filter((c) => c.group === g)
                        .map((c) => {
                          const active = c.number === activeCourt
                          const picked = selected.filter(
                            (s) => s.venueId === venueId && s.court === c.number,
                          ).length
                          return (
                            <button
                              key={c.number}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setCourt((p) => ({ ...p, [venueId]: c.number }))}
                              className={cn(
                                'relative min-w-20 flex-1 rounded-xl border-2 px-3 py-2 text-sm font-semibold transition-colors motion-reduce:transition-none',
                                active
                                  ? g === 'advance'
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-[oklch(0.55_0.13_235)] bg-[oklch(0.55_0.13_235)] text-white'
                                  : 'border-transparent bg-card hover:border-primary/30',
                              )}
                            >
                              {courtLabel(c.number)} 場
                              {picked > 0 && (
                                <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-warning text-[10px] text-white">
                                  {picked}
                                </span>
                              )}
                            </button>
                          )
                        })}
                    </div>
                  </div>
                ))}
              </div>
            </Step>

            {/* Step 4: slots */}
            <Step
              n={4}
              title={`選擇時段・${venue.name} ${courtLabel(activeCourt)} 場`}
              aside={
                <span
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-semibold',
                    group === 'advance'
                      ? 'bg-primary/10 text-primary'
                      : 'bg-sky/20 text-[oklch(0.42_0.12_235)]',
                  )}
                >
                  {GROUP_LABEL[group]}
                </span>
              }
            >
              <GroupNotice group={group} date={date} today={now.date} />
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
                {HOURS.map((hour) => {
                  const slot: SlotRef = { venueId, court: activeCourt, date, hour }
                  return (
                    <SlotCard
                      key={hour}
                      slot={slot}
                      group={group}
                      state={slotState(slot, ctx)}
                      onClick={() => toggle(slot)}
                    />
                  )
                })}
              </div>
              <StatusLegend />
            </Step>
          </div>

          <SelectionPanel
            ctx={ctx}
            date={date}
            membersBySlot={membersBySlot}
            onMembersChange={(key, members) =>
              setMembersBySlot((prev) => ({ ...prev, [key]: members }))
            }
            onRemove={(s) => setSelected((prev) => prev.filter((x) => slotKey(x) !== slotKey(s)))}
            onClear={() => setSelected([])}
            onSubmit={openConfirm}
          />
        </div>
      </div>

      <ConfirmDialog
  open={confirmOpen}
  onOpenChange={setConfirmOpen}
  selected={selected}
  membersBySlot={membersBySlot}
  onMembersChange={(key, members) =>
    setMembersBySlot((prev) => ({ ...prev, [key]: members }))
  }
  onDone={() => {
    setSelected([])
    setMembersBySlot({})
  }}
/>
      <LoginDialog
        open={loginOpen}
        onOpenChange={setLoginOpen}
        onLoggedIn={() => toast.info('已登入，請再次按下「確認登記」檢查內容。')}
      />
    </section>
  )
}


function ConfirmDialog({
  open,
  onOpenChange,
  selected,
  membersBySlot,
  onMembersChange,
  onDone,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  selected: SlotRef[]
  membersBySlot: MembersBySlot
  onMembersChange: (key: string, members: GroupMember[]) => void
  onDone: () => void
}) {
  const { submitRegistration, user } = useDemoStore()
  const [email, setEmail] = React.useState(user?.email ?? '')

  React.useEffect(() => {
    if (user?.email) setEmail(user.email)
  }, [user?.email])

  const submit = () => {
    const result = submitRegistration(selected, membersBySlot, email)
    if (!result.ok) {
      toast.error('登記資料有誤', { description: result.errors.join('；') })
      return
    }
    toast.success('登記成功！', { description: '已建立各時段的獨立抽籤登記。' })
    onOpenChange(false)
    onDone()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>確認團體登記</DialogTitle>
          <DialogDescription>
            每個時段請分別填寫 2、4 或 6 位成員。所有成員都會列入該筆預約名單。
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          <section className="space-y-2 rounded-xl border bg-primary/[0.03] p-4">
            <label htmlFor="registration-contact-email" className="text-sm font-semibold">中籤通知 Email <span className="text-destructive">*</span></label>
            <input
              id="registration-contact-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="請填寫可收信的 Email"
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
            />
            <p className="text-xs text-muted-foreground">抽籤結果將以此信箱作為通知對象；目前展示版尚未串接實際寄信服務。</p>
          </section>
          {selected.map((slot) => {
            const key = slotKey(slot)
            const members = membersBySlot[key] ?? []
            return (
              <section key={key} className="space-y-3 rounded-xl border p-4">
                <div className="font-semibold">
                  {getVenue(slot.venueId).name}・{courtLabel(slot.court)} 場・{dateLabel(slot.date)}・{slotLabel(slot.hour)}
                </div>
                <label className="flex items-center gap-3 text-sm">
                  <span className="shrink-0">團體人數</span>
                  <select
                    className="h-9 rounded-lg border bg-background px-3"
                    value={members.length || 2}
                    onChange={(event) => {
                      const count = Number(event.target.value)
                      const next = Array.from({ length: count }, (_, i) =>
                        members[i] ?? { studentId: '', name: '' },
                      )
                      onMembersChange(key, next)
                    }}
                  >
                    <option value={2}>2 人</option>
                    <option value={4}>4 人</option>
                    <option value={6}>6 人</option>
                  </select>
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  {members.map((member, index) => (
                    <div key={index} className="space-y-2 rounded-lg bg-muted/40 p-3">
                      <p className="text-xs font-semibold text-muted-foreground">成員 {index + 1}</p>
                      <input
                        aria-label={`成員 ${index + 1} 學號`}
                        className="h-9 w-full rounded-lg border bg-background px-3 text-sm"
                        placeholder="學號"
                        value={member.studentId}
                        onChange={(event) => {
                          const next = [...members]
                          next[index] = { ...member, studentId: event.target.value }
                          onMembersChange(key, next)
                        }}
                      />
                      <input
                        aria-label={`成員 ${index + 1} 姓名`}
                        className="h-9 w-full rounded-lg border bg-background px-3 text-sm"
                        placeholder="姓名"
                        value={member.name}
                        onChange={(event) => {
                          const next = [...members]
                          next[index] = { ...member, name: event.target.value }
                          onMembersChange(key, next)
                        }}
                      />
                    </div>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>返回修改</Button>
          <Button onClick={submit} disabled={selected.length === 0}>送出登記</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Step({
  n,
  title,
  aside,
  children,
}: {
  n: number
  title: string
  aside?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="mb-8">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <span className="flex size-7 items-center justify-center rounded-full bg-navy font-display text-sm font-bold text-white">
          {n}
        </span>
        <h3 className="text-lg font-bold">{title}</h3>
        {aside && <div className="ml-auto">{aside}</div>}
      </div>
      {children}
    </div>
  )
}

function DateStrip({
  today,
  value,
  selected,
  onChange,
}: {
  today: string
  value: string
  selected: SlotRef[]
  onChange: (d: string) => void
}) {
  const days = Array.from({ length: BOOKING_WINDOW_DAYS + 2 }, (_, i) => addDays(today, i - 1))
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
      <div className="flex min-w-max gap-2">
        {days.map((d, i) => {
          const disabled = i === 0 || i === days.length - 1
          const active = d === value
          const count = selected.filter((s) => s.date === d).length
          const note =
            i === 0
              ? '已過期'
              : i === days.length - 1
                ? '尚未開放'
                : d === today
                  ? '今天・即時組'
                  : '提前組登記中'
          const [, m, day] = d.split('-').map(Number)
          return (
            <button
              key={d}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => onChange(d)}
              className={cn(
                'relative w-[92px] rounded-2xl border-2 px-2 py-3 text-center transition-all motion-reduce:transition-none',
                active
                  ? 'border-primary bg-primary text-primary-foreground shadow-md shadow-primary/25'
                  : 'border-border bg-card hover:border-primary/40',
                disabled && 'cursor-not-allowed border-dashed bg-muted text-muted-foreground/60 hover:border-border',
              )}
            >
              <span className="block text-xs">{d === today ? '今天' : weekdayLabel(d)}</span>
              <span className="block font-display text-2xl leading-tight font-bold">
                {m}/{day}
              </span>
              <span
                className={cn(
                  'block text-[10px]',
                  active ? 'text-primary-foreground/80' : 'text-muted-foreground',
                )}
              >
                {note}
              </span>
              {count > 0 && (
                <span className="absolute -top-2 -right-1 flex size-5 items-center justify-center rounded-full bg-warning text-[10px] font-bold text-white">
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function GroupNotice({ group, date, today }: { group: LotteryGroup; date: string; today: string }) {
  let text: string
  if (group === 'advance') {
    text =
      date === today
        ? '今日提前組已於 00:00 完成抽籤，不再受理登記。想打今天的球，請改選當天即時抽籤組球場。'
        : `登記截止並抽籤：${dateLabel(date)} 00:00。請在此之前完成登記。`
  } else {
    text =
      date === today
        ? '每個場次於開始前 30 分鐘抽籤（例如 18:00 場次於 17:30 抽籤），請於抽籤前完成登記。'
        : `當天即時抽籤組於使用日當天 00:00 開放登記（${dateLabel(date)}）。`
  }
  return (
    <p className="mb-4 flex items-start gap-2 rounded-xl bg-secondary/70 px-3.5 py-2.5 text-sm text-secondary-foreground">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
      {text}
    </p>
  )
}

const STATUS_STYLE: Record<SlotStatus, string> = {
  available:
    'border-border bg-card hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-[0_10px_20px_-12px_oklch(0.43_0.16_259/0.6)] cursor-pointer',
  selected:
    'border-primary bg-primary text-primary-foreground shadow-[0_12px_24px_-12px_oklch(0.43_0.16_259/0.9)] cursor-pointer',
  blocked: 'border-dashed border-border bg-muted text-muted-foreground/70',
  limit: 'border-dashed border-border bg-muted text-muted-foreground/70',
  registered: 'border-warning/50 bg-warning-soft',
  won: 'border-success/50 bg-success-soft',
  lost: 'border-border bg-muted/70 text-muted-foreground',
  closed:
    'border-border text-muted-foreground bg-[repeating-linear-gradient(135deg,var(--muted)_0_8px,oklch(0.93_0.01_250)_8px_16px)]',
  drawn: 'border-border bg-muted/60 text-muted-foreground/70',
  'not-open': 'border-border bg-muted/40 text-muted-foreground',
  past: 'border-border bg-muted/40 text-muted-foreground',
}

function SlotCard({
  slot,
  group,
  state,
  onClick,
}: {
  slot: SlotRef
  group: LotteryGroup
  state: ReturnType<typeof slotState>
  onClick: () => void
}) {
  const draw = lotteryAt(slot.date, slot.hour, group)
  const applicants = demoApplicantCount(slot)
  const Icon =
    state.status === 'selected'
      ? Check
      : state.status === 'won'
        ? Trophy
        : state.status === 'available'
          ? null
          : Lock
  return (
    <button
      type="button"
      onClick={onClick}
      aria-disabled={!state.selectable}
      aria-pressed={state.status === 'selected'}
      aria-label={`${slotLabel(slot.hour)}，${state.label}${state.reason ? `，${state.reason}` : ''}`}
      title={state.reason}
      className={cn(
        'group relative rounded-2xl border-2 p-3 text-left transition-all duration-150 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        STATUS_STYLE[state.status],
      )}
    >
      <div className="flex items-start justify-between">
        <span className="font-display text-2xl leading-none font-bold">{hourLabel(slot.hour)}</span>
        {Icon && <Icon className="size-4 opacity-70" aria-hidden />}
      </div>
      <div className="text-[11px] opacity-70">至 {hourLabel(slot.hour + 1)}</div>
      <div
        className={cn(
          'mt-2 text-xs font-semibold',
          state.status === 'available' && 'text-primary',
          state.status === 'registered' && 'text-[oklch(0.5_0.12_65)]',
          state.status === 'won' && 'text-success',
        )}
      >
        {state.label}
      </div>
      {state.status === 'closed' && state.reason && (
        <div className="mt-2 rounded-lg bg-destructive/10 px-2 py-1.5 text-[11px] leading-relaxed text-destructive">
          {state.reason}
        </div>
      )}
      <div
        className={cn(
          'mt-1.5 flex items-center justify-between gap-1 text-[10px]',
          state.status === 'selected' ? 'text-primary-foreground/75' : 'text-muted-foreground',
        )}
      >
        <span>
          {GROUP_SHORT[group]}・{minutesLabel(draw.minutes)}抽
        </span>
        <span className="flex items-center gap-0.5">
          <Users className="size-3" aria-hidden />
          {applicants}
        </span>
      </div>
    </button>
  )
}

function StatusLegend() {
  const items: Array<[string, string]> = [
    ['可選擇', 'border-border bg-card'],
    ['已選擇', 'border-primary bg-primary'],
    ['不可選擇（間隔／上限）', 'border-dashed bg-muted'],
    ['已登記・待抽籤', 'border-warning/50 bg-warning-soft'],
    ['已中籤', 'border-success/50 bg-success-soft'],
    ['已封場', 'bg-[repeating-linear-gradient(135deg,var(--muted)_0_3px,oklch(0.88_0.01_250)_3px_6px)]'],
    ['已截止・已抽籤', 'bg-muted/60'],
  ]
  return (
    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
      {items.map(([label, cls]) => (
        <span key={label} className="flex items-center gap-1.5">
          <span className={cn('size-3.5 rounded border-2', cls)} />
          {label}
        </span>
      ))}
      <span className="flex items-center gap-1">
        <Users className="size-3" aria-hidden /> 目前登記人數
      </span>
    </div>
  )
}

function SelectionPanel({
  ctx,
  date,
  onRemove,
  onClear,
  onSubmit,
  membersBySlot,
  onMembersChange,
}: {
  ctx: SlotContext
  date: string
  membersBySlot: MembersBySlot
  onMembersChange: (key: string, members: GroupMember[]) => void
  onRemove: (s: SlotRef) => void
  onClear: () => void
  onSubmit: () => void
}) {
  const { selected, registrations } = ctx

  const dayExisting = registrations.filter(
    (r) =>
      r.slot.date === date &&
      (r.status === 'pending' || r.status === 'won'),
  )

  const daySelected = selected.filter((s) => s.date === date)
  const used = daySelected.length + dayExisting.length

  // 所有團體的實際占用時段
  const occupied = occupiedSlots(ctx).filter((o) => o.date === date)

  // 只有自己參與的預約才會產生間隔限制
  const personalOccupied = [
    ...selected
      .filter((s) => s.date === date)
      .map((s) => ({
        ...s,
        kind: '已選擇',
      })),
    ...registrations
      .filter(
        (r) =>
          r.slot.date === date &&
          (r.status === 'pending' || r.status === 'won'),
      )
      .map((r) => ({
        ...r.slot,
        kind: r.status === 'won' ? '已中籤' : '已登記',
      })),
  ]

  const sorted = [...selected].sort((a, b) =>
    a.date === b.date
      ? a.hour - b.hour
      : a.date < b.date
        ? -1
        : 1,
  )

  return (
    <aside className="lg:sticky lg:top-32 lg:self-start">
      <div className="overflow-hidden rounded-3xl border bg-card shadow-[0_20px_40px_-24px_oklch(0.4_0.12_260/0.45)]">
        <div className="bg-gradient-to-br from-primary to-[oklch(0.36_0.15_262)] p-5 text-primary-foreground">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">我的選擇</h3>
            <CalendarDays className="size-5 opacity-70" aria-hidden />
          </div>

          <p className="mt-1 text-xs text-primary-foreground/70">
            {dateLabel(date)}（{weekdayLabel(date)}）・兩場地合計
          </p>

          <div className="mt-4 flex items-end justify-between">
            <span className="font-display text-5xl leading-none font-bold">
              {used}
              <span className="text-2xl text-primary-foreground/60">
                {' '}/ {MAX_SLOTS_PER_DAY}
              </span>
            </span>

            <span className="text-right text-[11px] text-primary-foreground/70">
              本次選擇 {daySelected.length}
              <br />
              既有登記／中籤 {dayExisting.length}
            </span>
          </div>

          <Progress
            value={(used / MAX_SLOTS_PER_DAY) * 100}
            className="mt-3 h-2 bg-white/20 [&>div]:bg-white"
          />
        </div>

        <div className="space-y-4 p-5">
          <DayTimeline
            occupied={occupied}
            personalOccupied={personalOccupied}
            date={date}
          />

          {sorted.length === 0 ? (
            <p className="rounded-2xl border border-dashed p-4 text-center text-sm text-muted-foreground">
              尚未選擇時段。點選左側時段卡片即可加入。
            </p>
          ) : (
            <ul className="space-y-2">
              {sorted.map((s) => {
                const g = courtGroup(s.venueId, s.court)

                return (
                  <li
                    key={slotKey(s)}
                    className="space-y-3 rounded-xl border bg-background p-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-display text-lg font-bold text-primary">
                        {hourLabel(s.hour)}
                      </span>
                      <span className="min-w-0 flex-1 text-xs">
                        <span className="block font-medium text-foreground">
                          {getVenue(s.venueId).name} {courtLabel(s.court)} 場
                        </span>
                        <span className="text-muted-foreground">
                          {s.date !== date && `${dateLabel(s.date)}・`}
                          {GROUP_SHORT[g]}
                        </span>
                      </span>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`移除 ${hourLabel(s.hour)}`}
                        onClick={() => onRemove(s)}
                      >
                        <X />
                      </Button>
                    </div>
                    <div className="space-y-2 rounded-lg bg-muted/40 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold">團體成員（必須 2、4 或 6 人）</p>
                        <select
                          aria-label="團體人數"
                          className="h-8 rounded-lg border bg-background px-2 text-xs"
                          value={(membersBySlot[slotKey(s)] ?? []).length || 2}
                          onChange={(event) => {
                            const count = Number(event.target.value)
                            const current = membersBySlot[slotKey(s)] ?? []
                            onMembersChange(
                              slotKey(s),
                              Array.from({ length: count }, (_, i) =>
                                current[i] ?? { studentId: '', name: '' },
                              ),
                            )
                          }}
                        >
                          <option value={2}>2 人</option>
                          <option value={4}>4 人</option>
                          <option value={6}>6 人</option>
                        </select>
                      </div>
                      {(membersBySlot[slotKey(s)] ?? [
                        { studentId: ctx.userStudentId ?? '', name: '' },
                        { studentId: '', name: '' },
                      ]).map((member, index, list) => (
                        <div key={index} className="grid grid-cols-2 gap-2">
                          <input
                            aria-label={`成員 ${index + 1} 學號`}
                            className="h-9 min-w-0 rounded-lg border bg-background px-2 text-xs"
                            placeholder={`成員 ${index + 1} 學號`}
                            value={member.studentId}
                            onChange={(event) => {
                              const next = [...list]
                              next[index] = { ...member, studentId: event.target.value }
                              onMembersChange(slotKey(s), next)
                            }}
                          />
                          <input
                            aria-label={`成員 ${index + 1} 姓名`}
                            className="h-9 min-w-0 rounded-lg border bg-background px-2 text-xs"
                            placeholder={`成員 ${index + 1} 姓名`}
                            value={member.name}
                            onChange={(event) => {
                              const next = [...list]
                              next[index] = { ...member, name: event.target.value }
                              onMembersChange(slotKey(s), next)
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
            兩次使用之間至少空出一個完整時段，綜合球館與東區羽球場合併計算。
          </p>

          <div className="flex gap-2">
            <Button
              size="lg"
              className="flex-1 rounded-full"
              disabled={selected.length === 0}
              onClick={onSubmit}
            >
              <Send /> 確認登記
            </Button>

            {selected.length > 0 && (
              <Button
                size="lg"
                variant="outline"
                className="rounded-full"
                onClick={onClear}
              >
                清除
              </Button>
            )}
          </div>
        </div>
      </div>
    </aside>
  )
}

function DayTimeline({
  occupied,
  personalOccupied,
  date,
}: {
  occupied: Array<SlotRef & { kind: string }>
  personalOccupied: Array<SlotRef & { kind: string }>
  date: string
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-muted-foreground">
        當日使用時間軸（兩場地）
      </p>

      <div
        className="grid gap-0.5"
        style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}
      >
        {HOURS.map((h) => {
          const here = occupied.find((o) => o.hour === h)

          const near =
            !here &&
            personalOccupied.some(
              (o) =>
                o.date === date &&
                violatesGap(o, { ...o, hour: h }),
            )

          return (
            <div
              key={h}
              title={
                here
                  ? `${hourLabel(h)} ${getVenue(here.venueId).name} ${courtLabel(here.court)} 場（${here.kind}）`
                  : near
                    ? `${hourLabel(h)} 需間隔，不可選擇`
                    : `${hourLabel(h)} 可選擇`
              }
              className={cn(
                'h-7 rounded-[4px]',
                here?.kind === '已選擇' && 'bg-primary',
                here?.kind === '已登記' && 'bg-warning',
                here?.kind === '已中籤' && 'bg-success',
                near &&
                  'bg-[repeating-linear-gradient(135deg,var(--muted)_0_3px,oklch(0.85_0.01_250)_3px_6px)]',
                !here && !near && 'bg-secondary',
              )}
            />
          )
        })}
      </div>

      <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
        <span>08</span>
        <span>12</span>
        <span>16</span>
        <span>20</span>
        <span>23</span>
      </div>
    </div>
  )
}
