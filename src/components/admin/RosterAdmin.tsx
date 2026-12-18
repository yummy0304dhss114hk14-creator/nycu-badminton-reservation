import * as React from 'react'
import { Search, Trash2, UserRoundCheck, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { courtLabel, getVenue, slotLabel } from '@/lib/booking-rules'
import { useDemoStore } from '@/lib/demo-store'
import { Panel } from './shared'

type PointRecord = {
  id: string
  studentId: string
  name: string
  date: string
  reservationId: string
  reason: string
  admin: string
}

const STORAGE_KEY = 'nycu-badminton-admin-points-v1'

export function RosterAdmin() {
  const { allRegistrations } = useDemoStore()
  const [query, setQuery] = React.useState('')
  const [points, setPoints] = React.useState<PointRecord[]>([])
  const [loaded, setLoaded] = React.useState(false)
  const [selected, setSelected] = React.useState<string[]>([])
  const [date, setDate] = React.useState(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' }))
  const [reason, setReason] = React.useState('登記後未到場')
  const [admin, setAdmin] = React.useState('體育室場地組')

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) setPoints(JSON.parse(raw) as PointRecord[])
    } catch {
      toast.error('無法讀取違規紀錄')
    }
    setLoaded(true)
  }, [])

  React.useEffect(() => {
    if (!loaded) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(points))
    } catch {
      toast.error('違規紀錄無法儲存')
    }
  }, [loaded, points])

  const registrations = allRegistrations.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const visibleRegistrations = registrations.filter((r) => {
    const venue = getVenue(r.slot.venueId).name
    const memberMatch = (r.members ?? []).some((m) =>
      m.studentId.includes(query) || m.name.includes(query),
    )
    return !query || memberMatch || venue.includes(query) || r.slot.date.includes(query)
  })
  const selectedPeople = registrations.flatMap((r) =>
    (r.members ?? []).filter((m) => selected.includes(r.id + '::' + m.studentId)).map((m) => ({ registration: r, member: m })),
  )
  const totalPoints = (id: string) => points.filter((p) => p.studentId === id).length

  const toggleMember = (key: string) => {
    setSelected((old) => old.includes(key) ? old.filter((x) => x !== key) : [...old, key])
  }

  const addSelectedPoints = () => {
    if (!selectedPeople.length) {
      toast.error('請先勾選要計點的缺席成員')
      return
    }
    if (!reason.trim() || !date) {
      toast.error('請填寫計點日期及原因')
      return
    }
    const additions = selectedPeople.map(({ registration, member }) => ({
      id: 'vp-' + Date.now() + '-' + registration.id + '-' + member.studentId,
      studentId: member.studentId,
      name: member.name,
      date,
      reservationId: registration.id,
      reason: reason.trim(),
      admin: admin.trim() || '管理員',
    }))
    setPoints((old) => [...additions, ...old])
    setSelected([])
    toast.success('已為 ' + additions.length + ' 位成員各新增 1 點')
  }

  return (
    <div className="space-y-6">
      <Panel title="各場次預約名單" description="依預約場次分組查看團體名單。勾選實際缺席的登記成員，再統一新增違規點數。">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input className="pl-9" placeholder="搜尋學號、姓名、場地或日期" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="rounded-xl bg-primary/5 px-3 py-2 text-sm font-semibold text-primary">
            共 {visibleRegistrations.length} 筆場次・{visibleRegistrations.reduce((n, r) => n + (r.members?.length ?? 0), 0)} 位名單
          </div>
        </div>

        {visibleRegistrations.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">目前沒有符合條件的預約名單。</div>
        ) : (
          <div className="space-y-4">
            {visibleRegistrations.map((r) => {
              const members = r.members ?? []
              const status = r.status === 'won' ? '中籤' : r.status === 'pending' ? '待抽籤' : r.status === 'lost' ? '未中籤' : '已取消'
              const slotTitle = getVenue(r.slot.venueId).name + '・' + courtLabel(r.slot.court) + ' 面'
              return (
                <section key={r.id} className="overflow-hidden rounded-2xl border bg-card">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-4 py-3">
                    <div>
                      <h3 className="font-bold">{slotTitle}</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">{r.slot.date}・{slotLabel(r.slot.hour)}・預約編號 {r.id}</p>
                    </div>
                    <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold">{status}</span>
                  </div>
                  <div className="grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-3">
                    {members.map((m, index) => {
                      const key = r.id + '::' + m.studentId
                      const checked = selected.includes(key)
                      return (
                        <label key={key + '-' + index} className={'flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ' + (checked ? 'border-destructive bg-destructive/5' : 'hover:bg-muted/50')}>
                          <input type="checkbox" checked={checked} onChange={() => toggleMember(key)} className="size-4 accent-destructive" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">{m.name}</span>
                            <span className="block font-mono text-xs text-muted-foreground">{m.studentId}</span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block text-xs text-muted-foreground">累計</span>
                            <span className="text-sm font-bold">{totalPoints(m.studentId)} 點</span>
                          </span>
                          {checked && <span className="text-xs font-bold text-destructive">待計點</span>}
                        </label>
                      )
                    })}
                    {members.length === 0 && <p className="col-span-full px-2 py-4 text-sm text-muted-foreground">此筆預約沒有成員名單資料。</p>}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </Panel>

      <Panel title="缺席計點" description="只對已登記名單中實際缺席者計點；未登記的代打者及正常到場成員不列入。">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/60 p-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <UserRoundCheck className="size-4 text-primary" />
            已勾選 <span className="text-lg text-primary">{selectedPeople.length}</span> 位成員
          </div>
          <Button onClick={addSelectedPoints} disabled={!selectedPeople.length}>為勾選成員各計 1 點</Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1"><Label>計點日期</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <div className="space-y-1"><Label>處理管理員</Label><Input value={admin} onChange={(e) => setAdmin(e.target.value)} /></div>
          <div className="space-y-1 sm:col-span-1"><Label>計點原因</Label><Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="請填寫缺席原因" /></div>
        </div>
        <div className="mt-3 flex items-start gap-2 text-xs text-muted-foreground"><AlertCircle className="mt-0.5 size-4 shrink-0" />送出後，每位勾選成員會各新增 1 點，並保留對應的預約編號，方便日後查核。</div>
      </Panel>

      <Panel title="違規紀錄" description="查看已建立的計點資料；可刪除誤登紀錄。">
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[680px] text-sm">
            <thead className="bg-muted text-left text-xs text-muted-foreground"><tr><th className="px-3 py-2">日期</th><th className="px-3 py-2">成員</th><th className="px-3 py-2">原因／預約編號</th><th className="px-3 py-2">處理人</th><th className="px-3 py-2">操作</th></tr></thead>
            <tbody>
              {points.map((p) => <tr key={p.id} className="border-t"><td className="px-3 py-2">{p.date}</td><td className="px-3 py-2">{p.name}<span className="ml-2 text-xs text-muted-foreground">{p.studentId}</span></td><td className="px-3 py-2">{p.reason}<span className="block text-xs text-muted-foreground">{p.reservationId}</span></td><td className="px-3 py-2">{p.admin}</td><td className="px-3 py-2"><Button size="icon-sm" variant="ghost" aria-label="刪除紀錄" onClick={() => setPoints((old) => old.filter((x) => x.id !== p.id))}><Trash2 className="size-4" /></Button></td></tr>)}
              {points.length === 0 && <tr><td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">尚無違規紀錄。</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">展示模式：名單與計點資料儲存在此瀏覽器的 localStorage，尚未跨裝置同步或連接正式資料庫。</p>
      </Panel>
    </div>
  )
}
