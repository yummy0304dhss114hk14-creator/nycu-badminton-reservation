/**
 * Demo fixtures for the product surface.
 *
 * Everything here is stubbed data used until the database milestone
 * (see PLAN.md). Replace these generators with API calls; keep the shapes.
 */
import {
  HOURS,
  VENUES,
  addDays,
  courtGroup,
  isBefore,
  lotteryAt,
  slotKey,
  poolCourtNumber,
  poolSlotKey,
  type LotteryGroup,
  type Clock,
  type Closure,
  type SlotRef,
  type VenueId,
} from './booking-rules'

export interface DemoUser {
  id: string
  studentId: string
  name: string
  email: string
  department: string
}
export interface GroupMember {
  studentId: string
  name: string
}
export type RegistrationStatus = 'pending' | 'won' | 'lost' | 'cancelled'
export type EmailStatus = 'queued' | 'sent' | 'failed'

export interface ViolationPoint {
  id: string
  studentId: string
  name: string
  date: string
  reservationId: string
  reason: string
  admin: string
  source: 'absence' | 'cancellation'
}

export interface Registration {
  id: string
  userId: string
  slot: SlotRef
  status: RegistrationStatus
  createdAt: string
  members?: GroupMember[]
  contactEmail?: string
  emailStatus?: EmailStatus
  emailError?: string
  /** 中籤後取消：由該筆登記建立者承擔 1 點 */
  cancellationPoint?: boolean
  cancelledAt?: string
}

export const DEMO_STUDENTS: DemoUser[] = [
  {
    id: 'u-demo-1',
    studentId: '112550001',
    name: '陳品妤',
    email: 'student01@demo.nycu-badminton.test',
    department: '資訊工程學系',
  },
  {
    id: 'u-demo-2',
    studentId: '111511042',
    name: '林冠宇',
    email: 'student02@demo.nycu-badminton.test',
    department: '電機工程學系',
  },
]

export const DEMO_ADMIN = {
  account: 'admin@demo',
  name: '體育室場地組（展示）',
}

/** 穩定的偽隨機數（同一輸入永遠得到同一結果），讓展示資料不會每次重整都變化 */
export function stableHash(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

/** 展示用：每個場次目前的登記人數（晚間較熱門） */
export function demoApplicantCount(slot: SlotRef): number {
  const base = slot.hour >= 17 ? 9 : slot.hour >= 12 ? 4 : 1
  return base + Math.floor(stableHash(slotKey(slot)) * 9)
}

const SURNAMES = ['王', '李', '張', '劉', '陳', '楊', '黃', '吳', '趙', '周', '徐', '孫', '林', '許']
const GIVEN = ['○安', '○妤', '○宇', '○廷', '○涵', '○恩', '○翔', '○瑄', '○傑', '○晴']
export function demoMaskedName(seed: string): string {
  const a = Math.floor(stableHash(seed + 'a') * SURNAMES.length)
  const b = Math.floor(stableHash(seed + 'b') * GIVEN.length)
  return SURNAMES[a] + GIVEN[b]
}

export function buildDemoRegistrations(now: Clock, userId: string): Registration[] {
  const today = now.date
  const sameDayLate = isBefore(now, lotteryAt(today, 22, 'sameday'))
  const rows: Array<Omit<Registration, 'id' | 'userId'>> = [
    {
      slot: { venueId: 'gym', court: 2, date: today, hour: 12 },
      status: 'won',
      createdAt: `${addDays(today, -2)} 21:14`,
      emailStatus: 'sent',
    },
    {
      slot: { venueId: 'east', court: 1, date: today, hour: 16 },
      status: 'lost',
      createdAt: `${addDays(today, -2)} 21:15`,
    },
    {
      slot: { venueId: 'east', court: 4, date: today, hour: 22 },
      status: sameDayLate ? 'pending' : 'lost',
      createdAt: `${today} 00:05`,
    },
    {
      slot: { venueId: 'gym', court: 1, date: addDays(today, 1), hour: 19 },
      status: 'pending',
      createdAt: `${addDays(today, -1)} 12:30`,
    },
    {
      slot: { venueId: 'east', court: 3, date: addDays(today, 1), hour: 21 },
      status: 'pending',
      createdAt: `${addDays(today, -1)} 12:31`,
    },
    {
      slot: { venueId: 'gym', court: 3, date: addDays(today, -1), hour: 18 },
      status: 'won',
      createdAt: `${addDays(today, -3)} 20:02`,
      emailStatus: 'sent',
    },
    {
      slot: { venueId: 'east', court: 2, date: addDays(today, -1), hour: 20 },
      status: 'won',
      createdAt: `${addDays(today, -3)} 20:03`,
      emailStatus: 'failed',
      emailError: 'Email 服務尚未設定（展示資料）',
    },
    {
      slot: { venueId: 'gym', court: 5, date: addDays(today, -3), hour: 10 },
      status: 'cancelled',
      createdAt: `${addDays(today, -4)} 09:41`,
    },
  ]
  return rows.map((r, i) => ({ ...r, id: `r-${userId}-${i + 1}`, userId }))
}

export function buildDemoClosures(today: string): Closure[] {
  return [
    {
      id: 'c-pe',
      venueId: 'gym',
      courts: [],
      startDate: addDays(today, -60),
      endDate: addDays(today, 60),
      repeat: 'weekly',
      weekdays: [2, 4],
      startHour: 10,
      endHour: 12,
      reason: 'pe-class',
      note: '大一體育（羽球）',
    },
    {
      id: 'c-varsity',
      venueId: 'east',
      courts: [1, 2],
      startDate: addDays(today, -60),
      endDate: addDays(today, 60),
      repeat: 'weekly',
      weekdays: [1, 3, 5],
      startHour: 18,
      endHour: 20,
      reason: 'varsity',
      note: '校羽球代表隊例行練習',
    },
    {
      id: 'c-alumni',
      venueId: 'gym',
      courts: [6],
      startDate: addDays(today, -30),
      endDate: addDays(today, 90),
      repeat: 'weekly',
      weekdays: [6],
      startHour: 14,
      endHour: 17,
      reason: 'alumni',
      note: '交大校友羽球會',
    },
    {
      id: 'c-maint',
      venueId: 'east',
      courts: [],
      startDate: addDays(today, 3),
      endDate: addDays(today, 3),
      repeat: 'none',
      weekdays: [],
      startHour: 8,
      endHour: 12,
      reason: 'maintenance',
      note: '地坪清潔與網柱檢修',
    },
    {
      id: 'c-event',
      venueId: 'gym',
      courts: [],
      startDate: addDays(today, 5),
      endDate: addDays(today, 5),
      repeat: 'none',
      weekdays: [],
      startHour: 13,
      endHour: 18,
      reason: 'event',
      note: '校長盃羽球賽',
    },
  ]
}

/* ------------------------------ Admin -------------------------------- */

export interface LotteryRound {
  key: string
  slot: SlotRef
  group: 'advance' | 'sameday'
  applicants: number
  drawn: boolean
  winner?: string
  excluded: number
  emailStatus?: EmailStatus
  entries?: Registration[]
  assignedCourts?: number[]
}

export function buildLotteryRounds(
  date: string,
  now: Clock,
  isClosed: (s: SlotRef) => boolean,
): LotteryRound[] {
  const rounds: LotteryRound[] = []
  for (const venue of VENUES) {
    const groups: LotteryGroup[] = ['advance', 'sameday']
    for (const group of groups) {
      const courts = venue.courts.filter((court) => court.group === group)
      if (!courts.length) continue
      for (const hour of HOURS) {
        const slot: SlotRef = { venueId: venue.id, court: poolCourtNumber(venue.id, group), date, hour }
        if (courts.every((court) => isClosed({ ...slot, court: court.number }))) continue
        const key = poolSlotKey(slot)
        const drawn = !isBefore(now, lotteryAt(date, hour, group))
        const applicants = demoApplicantCount(slot)
        const r = stableHash(key + 'mail')
        rounds.push({ key, slot, group, applicants, drawn, excluded: drawn && stableHash(key + 'x') > 0.85 ? 1 : 0, winner: drawn && applicants > 0 ? demoMaskedName(key) : undefined, assignedCourts: drawn ? courts.slice(0, 1).map((court) => court.number) : [], emailStatus: drawn ? (r > 0.93 ? 'failed' : r > 0.88 ? 'queued' : 'sent') : undefined })
      }
    }
  }
  return rounds
}

export interface LotteryLog {
  id: string
  at: string
  group: 'advance' | 'sameday'
  scope: string
  rounds: number
  applicants: number
  winners: number
  excluded: number
  result: 'success' | 'skipped'
  message: string
}

export function buildLotteryLogs(now: Clock): LotteryLog[] {
  const logs: LotteryLog[] = []
  const today = now.date
  for (let d = 0; d >= -2; d--) {
    const date = addDays(today, d)
    logs.push({
      id: `log-adv-${date}`,
      at: `${date} 00:00:02`,
      group: 'advance',
      scope: `${date}｜綜合球館 1–3 面、東區 1–3 面`,
      rounds: 90,
      applicants: 412 + Math.floor(stableHash(date) * 120),
      winners: 84 + Math.floor(stableHash(date + 'w') * 6),
      excluded: 3 + Math.floor(stableHash(date + 'e') * 5),
      result: 'success',
      message: '完成：已鎖定場次結果，重複執行將略過（idempotent）',
    })
  }
  const hoursDone = HOURS.filter(
    (h) => !isBefore(now, lotteryAt(today, h, 'sameday')),
  ).reverse()
  for (const h of hoursDone.slice(0, 6)) {
    logs.unshift({
      id: `log-same-${today}-${h}`,
      at: `${today} ${String(h - 1).padStart(2, '0')}:30:01`,
      group: 'sameday',
      scope: `${today} ${String(h).padStart(2, '0')}:00｜綜合球館 4–6 面、東區 4–5 面`,
      rounds: 5,
      applicants: 20 + Math.floor(stableHash(`${today}${h}`) * 25),
      winners: 5,
      excluded: Math.floor(stableHash(`${today}${h}e`) * 2),
      result: 'success',
      message: '完成：中籤通知已排入寄送佇列',
    })
  }
  if (hoursDone.length > 0) {
    logs.splice(1, 0, {
      id: `log-dup-${today}`,
      at: `${today} ${String(hoursDone[0] - 1).padStart(2, '0')}:30:07`,
      group: 'sameday',
      scope: `${today} ${String(hoursDone[0]).padStart(2, '0')}:00（重複觸發）`,
      rounds: 0,
      applicants: 0,
      winners: 0,
      excluded: 0,
      result: 'skipped',
      message: '已有抽籤結果，略過以避免重複中籤',
    })
  }
  return logs
}

export function venueName(id: VenueId): string {
  return VENUES.find((v) => v.id === id)?.name ?? id
}
