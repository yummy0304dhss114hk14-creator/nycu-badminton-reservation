import * as React from 'react'
import { CalendarPlus, Pencil, Repeat, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  CLOSE_HOUR,
  CLOSURE_REASON_LABEL,
  HOURS,
  VENUES,
  addDays,
  dateLabel,
  courtLabel,
  getVenue,
  hourLabel,
  type Closure,
  type ClosureReason,
  type VenueId,
} from '@/lib/booking-rules'
import { useDemoStore } from '@/lib/demo-store'
import { cn } from '@/lib/utils'
import { Panel } from './shared'

const WEEK = ['日', '一', '二', '三', '四', '五', '六']

function describeRepeat(c: Closure): string {
  if (c.repeat === 'none') return dateLabel(c.startDate)
  const days = [...c.weekdays].sort().map((d) => `週${WEEK[d]}`).join('、')
  return `每${days}｜${dateLabel(c.startDate)}–${dateLabel(c.endDate)}`
}

export function ClosureAdmin() {
  const { closures, saveClosure, deleteClosure, now } = useDemoStore()
  const [editing, setEditing] = React.useState<Closure | null>(null)
  const [deleting, setDeleting] = React.useState<Closure | null>(null)
  const [venueFilter, setVenueFilter] = React.useState<'all' | VenueId>('all')

  const blank = (): Closure => ({
    id: `c-${Date.now()}`,
    venueId: 'gym',
    courts: [],
    startDate: now!.date,
    endDate: now!.date,
    repeat: 'none',
    weekdays: [],
    startHour: 8,
    endHour: 10,
    reason: 'pe-class',
    note: '',
  })

  const list = closures.filter((c) => venueFilter === 'all' || c.venueId === venueFilter)

  return (
    <Panel
      title="封場管理"
      description="封場時段會即時同步到學生端顯示為「已封場」，且不能參加抽籤。長期固定使用可設定每週重複。"
      action={
        <Button className="rounded-full" onClick={() => setEditing(blank())}>
          <CalendarPlus /> 新增封場
        </Button>
      }
    >
      <div className="mb-4 flex flex-wrap gap-2">
        {(['all', 'gym', 'east'] as const).map((v) => (
          <Button
            key={v}
            size="sm"
            variant={venueFilter === v ? 'default' : 'outline'}
            className="rounded-full"
            onClick={() => setVenueFilter(v)}
          >
            {v === 'all' ? '全部場地' : getVenue(v).name}
          </Button>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          尚無封場設定。
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-muted text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">場地</th>
                <th className="px-4 py-2.5 text-left font-medium">球場編號</th>
                <th className="px-4 py-2.5 text-left font-medium">日期</th>
                <th className="px-4 py-2.5 text-left font-medium">時間</th>
                <th className="px-4 py-2.5 text-left font-medium">封場原因</th>
                <th className="px-4 py-2.5 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id} className="border-t">
                  <td className="px-4 py-3 font-medium">{getVenue(c.venueId).name}</td>
                  <td className="px-4 py-3">{c.courts.length ? `${c.courts.map(courtLabel).join('、')} 面` : '全部球場'}</td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1.5">
                      {c.repeat === 'weekly' && <Repeat className="size-3.5 text-primary" aria-label="每週重複" />}
                      {describeRepeat(c)}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-display text-base font-semibold whitespace-nowrap">
                    {hourLabel(c.startHour)}–{hourLabel(c.endHour)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                      {CLOSURE_REASON_LABEL[c.reason]}
                    </span>
                    {c.note && <span className="ml-2 text-xs text-muted-foreground">{c.note}</span>}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <Button variant="ghost" size="icon-sm" aria-label="編輯" onClick={() => setEditing(c)}>
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="刪除"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeleting(c)}
                    >
                      <Trash2 />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <ClosureDialog
          initial={editing}
          isNew={!closures.some((c) => c.id === editing.id)}
          onClose={() => setEditing(null)}
          onSave={(c) => {
            const isNew = !closures.some((x) => x.id === c.id)
            saveClosure(c)
            setEditing(null)
            toast.success(isNew ? '已新增封場' : '已更新封場', {
              description: '學生端時段狀態已同步更新（展示模式）。',
            })
          }}
        />
      )}

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>刪除封場？</DialogTitle>
            <DialogDescription>
              {deleting &&
                `${getVenue(deleting.venueId).name}・${CLOSURE_REASON_LABEL[deleting.reason]}・${describeRepeat(deleting)}。刪除後，這些時段將重新開放登記。`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              取消
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleting) deleteClosure(deleting.id)
                setDeleting(null)
                toast.success('已刪除封場')
              }}
            >
              刪除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Panel>
  )
}

function ClosureDialog({
  initial,
  isNew,
  onClose,
  onSave,
}: {
  initial: Closure
  isNew: boolean
  onClose: () => void
  onSave: (c: Closure) => void
}) {
  const [c, setC] = React.useState<Closure>(initial)
  const venue = getVenue(c.venueId)
  const set = <K extends keyof Closure>(k: K, v: Closure[K]) => setC((p) => ({ ...p, [k]: v }))

  const errors: string[] = []
  if (c.endHour <= c.startHour) errors.push('結束時間必須晚於開始時間。')
  if (c.repeat === 'weekly' && c.weekdays.length === 0) errors.push('每週重複請至少選擇一天。')
  if (c.repeat === 'weekly' && c.endDate < c.startDate) errors.push('結束日期不可早於開始日期。')

  const save = () => {
    if (errors.length) return
    onSave({ ...c, endDate: c.repeat === 'none' ? c.startDate : c.endDate })
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isNew ? '新增封場' : '編輯封場'}</DialogTitle>
          <DialogDescription>設定不開放預約的場地、球場、日期與時間。</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>場地</Label>
              <Select
                value={c.venueId}
                onValueChange={(v) => setC((p) => ({ ...p, venueId: v as VenueId, courts: [] }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VENUES.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>封場原因</Label>
              <Select value={c.reason} onValueChange={(v) => set('reason', v as ClosureReason)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(CLOSURE_REASON_LABEL) as ClosureReason[]).map((r) => (
                    <SelectItem key={r} value={r}>
                      {CLOSURE_REASON_LABEL[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">球場編號</legend>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => set('courts', [])}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-sm',
                  c.courts.length === 0 ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted',
                )}
              >
                全部球場
              </button>
              {venue.courts.map((ct) => {
                const on = c.courts.includes(ct.number)
                return (
                  <button
                    key={ct.number}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      set(
                        'courts',
                        on ? c.courts.filter((n) => n !== ct.number) : [...c.courts, ct.number].sort(),
                      )
                    }
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-sm',
                      on ? 'border-primary bg-primary/10 font-semibold text-primary' : 'hover:bg-muted',
                    )}
                  >
                    {courtLabel(ct.number)} 面
                  </button>
                )
              })}
            </div>
          </fieldset>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Checkbox
                id="repeat"
                checked={c.repeat === 'weekly'}
                onCheckedChange={(v) =>
                  setC((p) => ({
                    ...p,
                    repeat: v ? 'weekly' : 'none',
                    endDate: v ? addDays(p.startDate, 112) : p.startDate,
                  }))
                }
              />
              <Label htmlFor="repeat">每週重複（體育課、校隊練習等長期固定使用）</Label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="c-start">{c.repeat === 'weekly' ? '開始日期' : '日期'}</Label>
                <Input
                  id="c-start"
                  type="date"
                  value={c.startDate}
                  onChange={(e) => e.target.value && set('startDate', e.target.value)}
                />
              </div>
              {c.repeat === 'weekly' && (
                <div className="space-y-2">
                  <Label htmlFor="c-end">結束日期</Label>
                  <Input
                    id="c-end"
                    type="date"
                    value={c.endDate}
                    onChange={(e) => e.target.value && set('endDate', e.target.value)}
                  />
                </div>
              )}
            </div>
            {c.repeat === 'weekly' && (
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="重複星期">
                {WEEK.map((w, i) => {
                  const on = c.weekdays.includes(i)
                  return (
                    <button
                      key={w}
                      type="button"
                      aria-pressed={on}
                      onClick={() =>
                        set('weekdays', on ? c.weekdays.filter((d) => d !== i) : [...c.weekdays, i])
                      }
                      className={cn(
                        'size-10 rounded-full border text-sm font-semibold',
                        on ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted',
                      )}
                    >
                      {w}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>開始時間</Label>
              <Select value={String(c.startHour)} onValueChange={(v) => set('startHour', Number(v))}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {HOURS.map((h) => (
                    <SelectItem key={h} value={String(h)}>
                      {hourLabel(h)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>結束時間</Label>
              <Select value={String(c.endHour)} onValueChange={(v) => set('endHour', Number(v))}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[...HOURS.slice(1), CLOSE_HOUR].map((h) => (
                    <SelectItem key={h} value={String(h)}>
                      {hourLabel(h)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="c-note">備註</Label>
            <Input
              id="c-note"
              placeholder="例如：大一體育（羽球）"
              value={c.note}
              onChange={(e) => set('note', e.target.value)}
            />
          </div>

          {errors.length > 0 && (
            <ul role="alert" className="list-disc space-y-1 rounded-xl bg-destructive/5 p-3 pl-7 text-sm text-destructive">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            取消
          </Button>
          <Button disabled={errors.length > 0} onClick={save}>
            {isNew ? '新增封場' : '儲存變更'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
