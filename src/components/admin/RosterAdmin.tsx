import * as React from 'react'
import { Search, UserRound, Plus, Trash2 } from 'lucide-react'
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
  const [studentId, setStudentId] = React.useState('')
  const [name, setName] = React.useState('')
  const [date, setDate] = React.useState(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' }))
  const [reservationId, setReservationId] = React.useState('')
  const [reason, setReason] = React.useState('')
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

  const registrations = allRegistrations
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const people = registrations.flatMap((r) =>
    (r.members ?? []).map((m) => ({ ...m, registration: r })),
  )
  const filteredPeople = people.filter((p) =>
    !query || p.studentId.includes(query) || p.name.includes(query),
  )
  const totalPoints = (id: string) => points.filter((p) => p.studentId === id).length
  const addPoint = () => {
    if (!studentId.trim() || !name.trim() || !reason.trim() || !date) {
      toast.error('請填妥學號、姓名、日期及違規原因')
      return
    }
    setPoints((old) => [{
      id: `vp-${Date.now()}`,
      studentId: studentId.trim(),
      name: name.trim(),
      date,
      reservationId: reservationId.trim(),
      reason: reason.trim(),
      admin: admin.trim() || '管理員',
    }, ...old])
    setStudentId('')
    setName('')
    setReservationId('')
    setReason('')
    toast.success('已新增 1 點違規紀錄')
  }

  return (
    <div className="space-y-6">
      <Panel title="預約名單" description="以實際團體登記資料列出每筆預約及所有成員；可用學號或姓名搜尋。">
        <div className="mb-4 relative max-w-sm">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="搜尋學號或姓名" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        {filteredPeople.length === 0 ? (
          <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">目前沒有符合條件的實際名單資料。</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-muted text-left text-xs text-muted-foreground">
                <tr><th className="px-3 py-2">成員</th><th className="px-3 py-2">預約場次</th><th className="px-3 py-2">狀態</th><th className="px-3 py-2">累計違規點數</th></tr>
              </thead>
              <tbody>
                {filteredPeople.map((p, i) => (
                  <tr key={p.registration.id + p.studentId + i} className="border-t">
                    <td className="px-3 py-3"><strong>{p.name}</strong><span className="ml-2 font-mono text-xs text-muted-foreground">{p.studentId}</span></td>
                    <td className="px-3 py-3">{getVenue(p.registration.slot.venueId).name}・{courtLabel(p.registration.slot.court)} 面・{p.registration.slot.date}・{slotLabel(p.registration.slot.hour)}</td>
                    <td className="px-3 py-3">{p.registration.status === 'won' ? '中籤' : p.registration.status === 'pending' ? '待抽籤' : p.registration.status === 'lost' ? '未中籤' : '已取消'}</td>
                    <td className="px-3 py-3 font-semibold">{totalPoints(p.studentId)} 點</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="違規計點" description="每筆違規新增 1 點，只對登記名單中實際缺席者計點；請逐人建立紀錄。">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1"><Label>學號</Label><Input value={studentId} onChange={(e) => setStudentId(e.target.value)} placeholder="輸入學號" /></div>
          <div className="space-y-1"><Label>姓名</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="輸入姓名" /></div>
          <div className="space-y-1"><Label>違規日期</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <div className="space-y-1"><Label>預約編號（選填）</Label><Input value={reservationId} onChange={(e) => setReservationId(e.target.value)} placeholder="預約 ID" /></div>
          <div className="space-y-1"><Label>處理管理員</Label><Input value={admin} onChange={(e) => setAdmin(e.target.value)} /></div>
          <div className="space-y-1"><Label>違規原因</Label><Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="例如：登記後未到場" /></div>
        </div>
        <div className="mt-3 flex justify-end"><Button onClick={addPoint}><Plus /> 新增 1 點</Button></div>
        <div className="mt-5 overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[680px] text-sm">
            <thead className="bg-muted text-left text-xs text-muted-foreground"><tr><th className="px-3 py-2">日期</th><th className="px-3 py-2">成員</th><th className="px-3 py-2">原因／預約</th><th className="px-3 py-2">處理人</th><th className="px-3 py-2">操作</th></tr></thead>
            <tbody>
              {points.map((p) => <tr key={p.id} className="border-t"><td className="px-3 py-2">{p.date}</td><td className="px-3 py-2">{p.name}<span className="ml-2 text-xs text-muted-foreground">{p.studentId}</span></td><td className="px-3 py-2">{p.reason}{p.reservationId && <span className="block text-xs text-muted-foreground">#{p.reservationId}</span>}</td><td className="px-3 py-2">{p.admin}</td><td className="px-3 py-2"><Button size="icon-sm" variant="ghost" aria-label="刪除紀錄" onClick={() => setPoints((old) => old.filter((x) => x.id !== p.id))}><Trash2 className="size-4" /></Button></td></tr>)}
              {points.length === 0 && <tr><td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">尚無違規紀錄。</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">目前為展示模式：紀錄儲存在此瀏覽器的 localStorage，尚未跨裝置同步或連接正式資料庫。</p>
      </Panel>
    </div>
  )
}
