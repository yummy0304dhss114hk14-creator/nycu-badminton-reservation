import * as React from 'react'
import { MapPin, Pencil } from 'lucide-react'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { CourtStrip, GroupLegend } from '@/components/home/VenuesSection'
import {
  BOOKING_WINDOW_DAYS,
  courtLabel,
  GROUP_LABEL,
  VENUES,
  addDays,
  weekdayLabel,
  type Venue,
  type VenueId,
} from '@/lib/booking-rules'
import { useDemoStore } from '@/lib/demo-store'
import { cn } from '@/lib/utils'
import { Panel, UsageGrid } from './shared'

type VenueInfo = Pick<Venue, 'name' | 'location' | 'description'>

export function VenueAdmin() {
  const { now } = useDemoStore()
  const [info, setInfo] = React.useState<Record<VenueId, VenueInfo>>(() =>
    Object.fromEntries(
      VENUES.map((v) => [v.id, { name: v.name, location: v.location, description: v.description }]),
    ) as Record<VenueId, VenueInfo>,
  )
  const [editing, setEditing] = React.useState<VenueId | null>(null)
  const [venueId, setVenueId] = React.useState<VenueId>('gym')
  const [date, setDate] = React.useState(now!.date)
  const days = Array.from({ length: BOOKING_WINDOW_DAYS }, (_, i) => addDays(now!.date, i))
  const venue = VENUES.find((v) => v.id === venueId)!

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {VENUES.map((v) => (
          <Panel
            key={v.id}
            title={info[v.id].name}
            description={v.enName}
            action={
              <Button size="sm" variant="outline" className="rounded-full" onClick={() => setEditing(v.id)}>
                <Pencil /> 編輯場地資訊
              </Button>
            }
          >
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-4 text-primary" /> {info[v.id].location}
            </p>
            <p className="mt-2 text-sm leading-relaxed">{info[v.id].description}</p>
            <div className="mt-4 space-y-2">
              <CourtStrip venue={v} size="sm" />
              <GroupLegend />
            </div>
            <table className="mt-4 w-full text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 text-left font-medium">球場</th>
                  <th className="py-2 text-left font-medium">抽籤組別</th>
                  <th className="py-2 text-left font-medium">抽籤時間</th>
                </tr>
              </thead>
              <tbody>
                {v.courts.map((c) => (
                  <tr key={c.number} className="border-b last:border-0">
                    <td className="py-2 font-semibold">{courtLabel(c.number)} 面</td>
                    <td className="py-2">{GROUP_LABEL[c.group]}</td>
                    <td className="py-2 text-muted-foreground">
                      {c.group === 'advance' ? '使用日 00:00' : '各場次開始前 30 分鐘'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        ))}
      </div>

      <Panel title="各時段預約狀態" description="選擇場地與日期，查看每面球場每個時段的狀態。">
        <div className="mb-4 flex flex-wrap gap-2">
          {VENUES.map((v) => (
            <Button
              key={v.id}
              size="sm"
              variant={venueId === v.id ? 'default' : 'outline'}
              className="rounded-full"
              onClick={() => setVenueId(v.id)}
            >
              {info[v.id].name}
            </Button>
          ))}
          <span className="mx-1 hidden w-px bg-border sm:block" />
          {days.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDate(d)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium',
                d === date ? 'border-primary bg-primary/10 text-primary' : 'hover:bg-muted',
              )}
            >
              {d.slice(5).replace('-', '/')} {weekdayLabel(d)}
            </button>
          ))}
        </div>
        <UsageGrid venue={venue} date={date} />
      </Panel>

      {editing && (
        <EditVenueDialog
          value={info[editing]}
          onClose={() => setEditing(null)}
          onSave={(v) => {
            setInfo((p) => ({ ...p, [editing]: v }))
            setEditing(null)
            toast.success('場地資訊已更新', { description: '展示模式：變更僅保留在此分頁。' })
          }}
        />
      )}
    </div>
  )
}

function EditVenueDialog({
  value,
  onClose,
  onSave,
}: {
  value: VenueInfo
  onClose: () => void
  onSave: (v: VenueInfo) => void
}) {
  const [draft, setDraft] = React.useState(value)
  const invalid = !draft.name.trim() || !draft.location.trim()
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>編輯場地資訊</DialogTitle>
          <DialogDescription>球場數量與抽籤分組依正式規則固定，不在此修改。</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="v-name">場地名稱</Label>
            <Input id="v-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="v-loc">位置</Label>
            <Input
              id="v-loc"
              value={draft.location}
              onChange={(e) => setDraft({ ...draft, location: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="v-desc">場地說明</Label>
            <Textarea
              id="v-desc"
              rows={4}
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
          </div>
          {invalid && <p className="text-sm text-destructive">場地名稱與位置不可空白。</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            取消
          </Button>
          <Button disabled={invalid} onClick={() => onSave(draft)}>
            儲存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
