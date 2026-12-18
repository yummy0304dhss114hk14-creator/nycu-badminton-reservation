
function SelectionPanel({
  ctx,
  date,
  onRemove,
  onClear,
  onSubmit,
}: {
  ctx: SlotContext
  date: string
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
                    className="flex items-center gap-3 rounded-xl border bg-background px-3 py-2"
                  >
                    <span className="font-display text-lg font-bold text-primary">
                      {hourLabel(s.hour)}
                    </span>

                    <span className="min-w-0 flex-1 text-xs">
                      <span className="block font-medium text-foreground">
                        {getVenue(s.venueId).name} 第 {s.court} 面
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
                  ? `${hourLabel(h)} ${getVenue(here.venueId).name} 第 ${here.court} 面（${here.kind}）`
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
