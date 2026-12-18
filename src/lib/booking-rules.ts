/**
 * NYCU 羽球場預約規則 — single source of truth.
 *
 * Pure functions only (no React, no browser APIs) so the same module can be
 * imported by the future server-side registration API and the lottery job.
 * The UI greys out slots with these functions; the backend must call
 * `validateRegistration` again before saving anything.
 */

export type VenueId = 'gym' | 'east'
export type LotteryGroup = 'advance' | 'sameday'

export interface Court {
  venueId: VenueId
  number: number
  group: LotteryGroup
}

export interface Venue {
  id: VenueId
  name: string
  enName: string
  location: string
  description: string
  features: string[]
  image: string
  imageCredit: string
  courts: Court[]
}

/** 每日開放時段：08:00–09:00 … 22:00–23:00（以開始整點表示） */
export const OPEN_HOUR = 8
export const CLOSE_HOUR = 23
export const HOURS: number[] = Array.from(
  { length: CLOSE_HOUR - OPEN_HOUR },
  (_, i) => OPEN_HOUR + i,
)

/** 每位使用者每個使用日期最多登記的時段數 */
export const MAX_SLOTS_PER_DAY = 5
/** 兩次使用的開始時間至少相差 2 小時（＝中間空出一個完整時段） */
export const MIN_GAP_HOURS = 2
/** 當天即時抽籤組：場次開始前 30 分鐘抽籤 */
export const SAME_DAY_LEAD_MINUTES = 30
/** 可登記的日期範圍（含今天），系統設定值 */
export const BOOKING_WINDOW_DAYS = 7

function makeCourts(
  venueId: VenueId,
  advance: number,
  sameday: number,
): Court[] {
  return [
    ...Array.from({ length: advance }, (_, i) => ({
      venueId,
      number: i + 1,
      group: 'advance' as const,
    })),
    ...Array.from({ length: sameday }, (_, i) => ({
      venueId,
      number: advance + i + 1,
      group: 'sameday' as const,
    })),
  ]
}

export const VENUES: Venue[] = [
  {
    id: 'gym',
    name: '綜合球館',
    enName: 'Multi-purpose Gymnasium',
    location: '光復校區・綜合球館 2F 羽球場',
    description:
      '共 6 個球場，A–C 場為提前一天抽籤組，D–F 場為當天即時抽籤組。',
    features: ['室內木地板', '6 面球場', '更衣淋浴', '夜間照明'],
    image: '/img/image%20(1).jpg',
    imageCredit: 'Shuhuif / Wikimedia Commons, CC BY-SA 4.0',
    courts: makeCourts('gym', 3, 3),
  },
  {
    id: 'east',
    name: '東區羽球場',
    enName: 'East Badminton Courts',
    location: '光復校區・東區運動場旁',
    description:
      '共 5 個球場，A–C 場為提前一天抽籤組，D–E 場為當天即時抽籤組。',
    features: ['PU 場地', '5 面球場', '鄰近宿舍區', '夜間照明'],
    image: '/img/image.jpg',
    imageCredit: '國立陽明交通大學體育室官方照片',
    courts: makeCourts('east', 3, 2),
  },
]

export const GROUP_LABEL: Record<LotteryGroup, string> = {
  advance: '提前一天抽籤組',
  sameday: '當天即時抽籤組',
}

export const GROUP_SHORT: Record<LotteryGroup, string> = {
  advance: '提前組',
  sameday: '即時組',
}

export function getVenue(id: VenueId): Venue {
  const venue = VENUES.find((v) => v.id === id)
  if (!venue) throw new Error(`Unknown venue ${id}`)
  return venue
}

export function courtLabel(court: number): string {
  return String.fromCharCode(64 + court)
}

export function courtGroup(venueId: VenueId, court: number): LotteryGroup {
  const c = getVenue(venueId).courts.find((x) => x.number === court)
  if (!c) throw new Error(`Unknown court ${venueId}#${court}`)
  return c.group
}

const pad = (n: number) => String(n).padStart(2, '0')

export function hourLabel(hour: number): string {
  return `${pad(hour)}:00`
}

export function slotLabel(hour: number): string {
  return `${pad(hour)}:00–${pad(hour + 1)}:00`
}

export function minutesLabel(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
}

/* ------------------------------------------------------------------ */
/* Dates (all in Asia/Taipei, represented as YYYY-MM-DD strings)       */
/* ------------------------------------------------------------------ */

export interface Clock {
  /** YYYY-MM-DD in Asia/Taipei */
  date: string
  /** minutes since 00:00 in Asia/Taipei */
  minutes: number
}

export function taipeiNow(at: Date = new Date()): Clock {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(at)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00'
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
  }
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`
}

export function weekday(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

const WEEKDAY_ZH = ['日', '一', '二', '三', '四', '五', '六']
export function weekdayLabel(date: string): string {
  return `週${WEEKDAY_ZH[weekday(date)]}`
}

export function dateLabel(date: string): string {
  const [, m, d] = date.split('-').map(Number)
  return `${m} 月 ${d} 日`
}

/* ------------------------------------------------------------------ */
/* Lottery schedule                                                    */
/* ------------------------------------------------------------------ */

/** 抽籤（也是登記截止）時間 */
export function lotteryAt(
  date: string,
  hour: number,
  group: LotteryGroup,
): Clock {
  if (group === 'advance') return { date, minutes: 0 }
  return { date, minutes: hour * 60 - SAME_DAY_LEAD_MINUTES }
}

export function lotteryLabel(
  date: string,
  hour: number,
  group: LotteryGroup,
): string {
  const at = lotteryAt(date, hour, group)
  return `${dateLabel(at.date)} ${minutesLabel(at.minutes)}`
}

export function isBefore(a: Clock, b: Clock): boolean {
  return a.date < b.date || (a.date === b.date && a.minutes < b.minutes)
}

export type RegistrationWindow =
  | { open: true }
  | { open: false; reason: 'past' | 'drawn' | 'not-open' | 'out-of-window' }

/**
 * 是否仍可登記：
 * - 提前一天抽籤組：可在開放範圍內登記，至使用日當天 00:00 抽籤前截止。
 * - 當天即時抽籤組：使用日當天 00:00 起開放，至場次開始前 30 分鐘截止。
 */
export function registrationWindow(
  date: string,
  hour: number,
  group: LotteryGroup,
  now: Clock,
): RegistrationWindow {
  if (date < now.date) return { open: false, reason: 'past' }
  if (date > addDays(now.date, BOOKING_WINDOW_DAYS - 1))
    return { open: false, reason: 'out-of-window' }
  if (group === 'sameday' && date !== now.date)
    return { open: false, reason: 'not-open' }
  if (!isBefore(now, lotteryAt(date, hour, group)))
    return { open: false, reason: 'drawn' }
  return { open: true }
}

/* ------------------------------------------------------------------ */
/* Slots, closures and the interval rule                               */
/* ------------------------------------------------------------------ */

export interface SlotRef {
  venueId: VenueId
  court: number
  date: string
  hour: number
}

export function slotKey(s: SlotRef): string {
  return `${s.date}|${s.venueId}|${s.court}|${s.hour}`
}

/** 抽籤池以球館、日期、時段及抽籤組別為單位。 */
export function poolCourts(venueId: VenueId, group: LotteryGroup): number[] {
  return getVenue(venueId).courts.filter((court) => court.group === group).map((court) => court.number)
}

export function poolCourtNumber(venueId: VenueId, group: LotteryGroup): number {
  const first = poolCourts(venueId, group)[0]
  if (!first) throw new Error(`No courts for ${venueId}/${group}`)
  return first
}

export function poolSlotKey(s: SlotRef): string {
  const group = courtGroup(s.venueId, s.court)
  return `${s.date}|${s.venueId}|${group}|${s.hour}`
}

export function describeSlot(s: SlotRef): string {
  return `${getVenue(s.venueId).name} ${courtLabel(s.court)} 場 ${hourLabel(s.hour)}`
}

export type ClosureReason =
  | 'pe-class'
  | 'varsity'
  | 'alumni'
  | 'corporate'
  | 'maintenance'
  | 'event'
  | 'other'

export const CLOSURE_REASON_LABEL: Record<ClosureReason, string> = {
  'pe-class': '體育課',
  varsity: '校隊練習',
  alumni: '校友長期預約',
  corporate: '企業長期借用',
  maintenance: '場地維護',
  event: '學校活動',
  other: '其他特殊用途',
}

export interface Closure {
  id: string
  venueId: VenueId
  /** 球場編號；空陣列代表整個場地 */
  courts: number[]
  /** 單次封場：startDate = endDate；每週重複：在區間內符合 weekdays 的日期 */
  startDate: string
  endDate: string
  repeat: 'none' | 'weekly'
  /** 0 = 週日 … 6 = 週六，只在 repeat = weekly 時使用 */
  weekdays: number[]
  /** 開始整點（含） */
  startHour: number
  /** 結束整點（不含），例如 10–12 代表 10:00–12:00 */
  endHour: number
  reason: ClosureReason
  note: string
}

export function closureApplies(closure: Closure, slot: SlotRef): boolean {
  if (closure.venueId !== slot.venueId) return false
  if (closure.courts.length > 0 && !closure.courts.includes(slot.court))
    return false
  if (slot.date < closure.startDate || slot.date > closure.endDate) return false
  if (closure.repeat === 'weekly' && !closure.weekdays.includes(weekday(slot.date)))
    return false
  return slot.hour >= closure.startHour && slot.hour < closure.endHour
}

export function findClosure(
  closures: Closure[],
  slot: SlotRef,
): Closure | undefined {
  return closures.find((c) => closureApplies(c, slot))
}

/** 兩個時段是否違反間隔規則（同日、開始時間差小於 2 小時，含同一時段） */
export function violatesGap(a: SlotRef, b: SlotRef): boolean {
  return a.date === b.date && Math.abs(a.hour - b.hour) < MIN_GAP_HOURS
}

/**
 * 找出與候選時段衝突的既有時段（已選擇、已登記等待抽籤、已中籤），
 * 不分綜合球館或東區羽球場。
 */
export function findGapConflict(
  candidate: SlotRef,
  occupied: SlotRef[],
): SlotRef | undefined {
  return occupied.find(
    (o) => slotKey(o) !== slotKey(candidate) && violatesGap(o, candidate),
  )
}

export interface ValidationResult {
  ok: boolean
  errors: string[]
}

/**
 * 送出登記前的完整驗證（前端確認頁與後端 API 共用）。
 * @param selected 本次欲送出的時段
 * @param existing 使用者既有、仍有效的時段（等待抽籤＋已中籤）
 */
export function validateRegistration(input: {
  selected: SlotRef[]
  existing: SlotRef[]
  closures: Closure[]
  now: Clock
}): ValidationResult {
  const { selected, existing, closures, now } = input
  const errors: string[] = []

  if (selected.length === 0) errors.push('尚未選擇任何時段。')

  const keys = new Set<string>()
  for (const s of selected) {
    const k = slotKey(s)
    if (keys.has(k)) errors.push(`${describeSlot(s)} 重複選擇。`)
    keys.add(k)
    if (existing.some((e) => slotKey(e) === k))
      errors.push(`${describeSlot(s)} 已經登記過。`)
  }

  const dates = new Set(selected.map((s) => s.date))
  for (const date of dates) {
    const total =
      selected.filter((s) => s.date === date).length +
      existing.filter((e) => e.date === date).length
    if (total > MAX_SLOTS_PER_DAY)
      errors.push(
        `${dateLabel(date)} 共 ${total} 個時段，超過每人最多 ${MAX_SLOTS_PER_DAY} 個時段的上限。`,
      )
  }

  for (const s of selected) {
    const group = courtGroup(s.venueId, s.court)
    const win = registrationWindow(s.date, s.hour, group, now)
    if (!win.open) errors.push(`${describeSlot(s)} 已非可登記時間。`)
    const groupPool = getVenue(s.venueId).courts.filter((court) => court.group === group)
    const closedCourts = groupPool.filter((court) => !!findClosure(closures, { ...s, court: court.number }))
    if (groupPool.length > 0 && closedCourts.length === groupPool.length) {
      const closure = findClosure(closures, { ...s, court: groupPool[0].number })
      errors.push(`${getVenue(s.venueId).name} ${dateLabel(s.date)} ${slotLabel(s.hour)} 已無可用球場${closure ? `（${CLOSURE_REASON_LABEL[closure.reason]}）` : ''}。`)
    }
  }

  const all = [...existing, ...selected]
  const reported = new Set<string>()
  for (let i = 0; i < selected.length; i++) {
    for (const other of all) {
      const a = selected[i]
      if (slotKey(a) === slotKey(other) || !violatesGap(a, other)) continue
      const pair = [slotKey(a), slotKey(other)].sort().join('~')
      if (reported.has(pair)) continue
      reported.add(pair)
      errors.push(
        `${describeSlot(a)} 與 ${describeSlot(other)} 相鄰或重疊，兩次使用之間至少需空出一個完整時段。`,
      )
    }
  }

  return { ok: errors.length === 0, errors }
}
