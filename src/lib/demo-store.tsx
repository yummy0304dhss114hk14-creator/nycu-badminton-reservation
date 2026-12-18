
import * as React from 'react'

import {
  taipeiNow,
  courtGroup,
  isBefore,
  lotteryAt,
  validateRegistration,
  slotKey,
  poolCourts,
  poolSlotKey,
  findClosure,
  type Clock,
  type Closure,
  type SlotRef,
  type ValidationResult,
} from './booking-rules'
import {
  DEMO_STUDENTS,
  buildDemoClosures,
  buildDemoRegistrations,
  type DemoUser,
  type GroupMember,
  type Registration,
  type ViolationPoint,
} from './fixtures'

const STORAGE_KEY = 'nycu-badminton-demo-v2'

type MembersBySlot = Record<string, GroupMember[]>

interface DemoStore {
  now: Clock | null
  user: DemoUser | null
  isAdmin: boolean
  /** 全站所有預約，供球場占用狀態判斷 */
  allRegistrations: Registration[]
  /** 登入者建立或參與的預約 */
  registrations: Registration[]
  closures: Closure[]
  violationPoints: ViolationPoint[]
  addAbsencePoints: (records: Omit<ViolationPoint, 'id' | 'source'>[]) => void
  deleteViolationPoint: (id: string) => void
  loginAs: (userId: string) => void
  logout: () => void
  loginAdmin: () => void
  logoutAdmin: () => void
  submitRegistration: (
    slots: SlotRef[],
    membersBySlot?: MembersBySlot,
    contactEmail?: string,
    splitPairsBySlot?: Record<string, boolean>,
  ) => ValidationResult
  cancelRegistration: (id: string) => void
  retryEmail: (id: string) => void
  saveClosure: (closure: Closure) => void
  deleteClosure: (id: string) => void
}

interface PersistedData {
  registrations: Registration[]
  closures: Closure[]
  userId: string | null
  violationPoints?: ViolationPoint[]
}

const Ctx = React.createContext<DemoStore | null>(null)

function getMembers(registration: Registration): GroupMember[] {
  if (registration.members?.length) return registration.members

  const owner = DEMO_STUDENTS.find(
    (student) => student.id === registration.userId,
  )

  return owner
    ? [{ studentId: owner.studentId, name: owner.name }]
    : []
}

function isActive(registration: Registration) {
  return (
    registration.status === 'pending' ||
    registration.status === 'won'
  )
}

function drawDueRegistrations(registrations: Registration[], now: Clock, closures: Closure[]): Registration[] {
  const due = new Map<string, Registration[]>()
  for (const registration of registrations) {
    if (registration.status !== 'pending') continue
    const group = courtGroup(registration.slot.venueId, registration.slot.court)
    if (isBefore(now, lotteryAt(registration.slot.date, registration.slot.hour, group))) continue
    const key = poolSlotKey(registration.slot)
    due.set(key, [...(due.get(key) ?? []), registration])
  }
  if (due.size === 0) return registrations
  const updates = new Map<string, Registration>()
  for (const entries of due.values()) {
    const first = entries[0]
    const group = courtGroup(first.slot.venueId, first.slot.court)
    const availableCourts = poolCourts(first.slot.venueId, group).filter((court) => !findClosure(closures, { ...first.slot, court }))
    const shuffled = [...entries].sort(() => Math.random() - 0.5)
    const winners = shuffled.slice(0, availableCourts.length)
    const assigned = new Map(winners.map((entry, index) => [entry.id, availableCourts[index]]))
    for (const entry of entries) {
      const court = assigned.get(entry.id)
      updates.set(entry.id, court ? { ...entry, slot: { ...entry.slot, court }, status: 'won', emailStatus: 'queued' } : { ...entry, status: 'lost' })
    }
  }
  return registrations.map((registration) => updates.get(registration.id) ?? registration)
}

function semesterStartDate(date: string) {
  const [year, month] = date.split('-').map(Number)
  if (month >= 8) return `${year}-08-01`
  if (month <= 1) return `${year - 1}-08-01`
  return `${year}-02-01`
}

function violatesMemberGap(a: SlotRef, b: SlotRef) {
  return a.date === b.date && Math.abs(a.hour - b.hour) < 2
}

export function DemoStoreProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [now, setNow] = React.useState<Clock | null>(null)
  const [user, setUser] = React.useState<DemoUser | null>(null)
  const [isAdmin, setIsAdmin] = React.useState(false)
  const [allRegistrations, setAllRegistrations] = React.useState<
    Registration[]
  >([])
  const [closures, setClosures] = React.useState<Closure[]>([])
  const [violationPoints, setViolationPoints] = React.useState<ViolationPoint[]>([])
  const [hydrated, setHydrated] = React.useState(false)

  React.useEffect(() => {
    const first = taipeiNow()
    setNow(first)

    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)

      if (saved) {
        const data = JSON.parse(saved) as PersistedData

        setAllRegistrations(
          Array.isArray(data.registrations)
            ? data.registrations
            : [],
        )

        setViolationPoints(Array.isArray(data.violationPoints) ? data.violationPoints : (Array.isArray(data.registrations) ? data.registrations.filter((r) => r.cancellationPoint).map((r) => ({ id: `cancel-${r.id}`, studentId: DEMO_STUDENTS.find((student) => student.id === r.userId)?.studentId ?? '', name: DEMO_STUDENTS.find((student) => student.id === r.userId)?.name ?? '預約登記人', date: (r.cancelledAt ?? r.createdAt).slice(0, 10), reservationId: r.id, reason: '取消已中籤預約', admin: '系統', source: 'cancellation' as const })).filter((point) => point.studentId) : []))

        setClosures(
          Array.isArray(data.closures)
            ? data.closures
            : buildDemoClosures(first.date),
        )

        const savedUser = DEMO_STUDENTS.find(
          (student) => student.id === data.userId,
        )

        if (savedUser) setUser(savedUser)
      } else {
        setClosures(buildDemoClosures(first.date))
      }
    } catch {
      setClosures(buildDemoClosures(first.date))
    }

    setHydrated(true)

    const timer = window.setInterval(
      () => setNow(taipeiNow()),
      5_000,
    )

    return () => window.clearInterval(timer)
  }, [])

  React.useEffect(() => {
    if (!now || !hydrated) return
    setAllRegistrations((previous) => drawDueRegistrations(previous, now, closures))
  }, [now, hydrated, closures])

  React.useEffect(() => {
    if (!hydrated) return

    const data: PersistedData = {
      registrations: allRegistrations,
      closures,
      violationPoints,
      userId: user?.id ?? null,
    }

    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(data),
      )
    } catch {
      // The app remains usable if browser storage is unavailable.
    }
  }, [hydrated, allRegistrations, closures, violationPoints, user])

  // 登入者建立或參與的預約。
  const registrations = React.useMemo(() => {
    if (!user) return []

    return allRegistrations.filter(
      (registration) =>
        registration.userId === user.id ||
        getMembers(registration).some(
          (member) => member.studentId === user.studentId,
        ),
    )
  }, [allRegistrations, user])

  const loginAs = React.useCallback(
    (userId: string) => {
      const selectedUser = DEMO_STUDENTS.find(
        (student) => student.id === userId,
      )

      if (!selectedUser) return

      setUser(selectedUser)

      if (!now) return

      setAllRegistrations((previous) => {
        const alreadySeeded = previous.some(
          (registration) =>
            registration.userId === selectedUser.id,
        )

        if (alreadySeeded) return previous

        return [
          ...buildDemoRegistrations(now, selectedUser.id),
          ...previous,
        ]
      })
    },
    [now],
  )

  const submitRegistration = React.useCallback(
    (
      slots: SlotRef[],
      membersBySlot?: MembersBySlot,
      contactEmail?: string,
      splitPairsBySlot?: Record<string, boolean>,
    ): ValidationResult => {
      if (!user || !now) {
        return {
          ok: false,
          errors: ['請先登入後再送出登記。'],
        }
      }

      const semesterStart = semesterStartDate(now.date)
      const ownerCancellationPoints = violationPoints.filter(
        (point) => point.studentId === user.studentId && point.date >= semesterStart,
      ).length
      if (ownerCancellationPoints >= 2) {
        return {
          ok: false,
          errors: ['你本學期已累積 2 點違規紀錄，暫停本學期預約資格。'],
        }
      }

      if (!contactEmail?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
        return { ok: false, errors: ['請填寫有效的 Email，作為中籤通知信箱。'] }
      }

      if (!slots.length) {
        return {
          ok: false,
          errors: ['請至少選擇一個時段。'],
        }
      }

      const activeRegistrations =
        allRegistrations.filter(isActive)

      // 檢查登記時間、封場與基本規則。
      const baseResult = validateRegistration({
        selected: slots,
        existing: [],
        closures,
        now,
      })

      if (!baseResult.ok) return baseResult

      // 全站同一球場、同一時段只能有一筆有效團體登記。
      const occupiedKeys = new Set(
        activeRegistrations
          .filter((registration) => registration.status === 'won')
          .map((registration) => poolSlotKey(registration.slot)),
      )

      const occupiedErrors = slots
        .filter((slot) => occupiedKeys.has(poolSlotKey(slot)))
        .map(() => '部分時段已經有其他團體登記，請重新選擇。')

      if (occupiedErrors.length) {
        return {
          ok: false,
          errors: [...new Set(occupiedErrors)],
        }
      }

      // 每個時段各自使用一份成員名單；團體必須為 2、4 或 6 人。
      const entries = slots.flatMap((slot) => {
        const members = membersBySlot?.[slotKey(slot)] ?? [
          { studentId: user.studentId, name: user.name },
        ]
        if (splitPairsBySlot?.[slotKey(slot)] && members.length === 4) {
          return [
            { slot, members: members.slice(0, 2) },
            { slot, members: members.slice(2, 4) },
          ]
        }
        return [{ slot, members }]
      })

      const memberErrors: string[] = []

      for (const entry of entries) {
        const ids = entry.members.map((member) =>
          member.studentId.trim(),
        )

        if (ids.some((id) => !id)) {
          memberErrors.push('團體成員的學號不可空白。')
        }

        if (
          entry.members.some((member) => !member.name.trim())
        ) {
          memberErrors.push('團體成員的姓名不可空白。')
        }

        if (new Set(ids).size !== ids.length) {
          memberErrors.push(
            '同一團體不可重複填寫相同學號。',
          )
        }

        if (![2, 4, 6].includes(entry.members.length)) {
          memberErrors.push(
            '每筆團體預約必須有 2、4 或 6 位成員。',
          )
        }
      }

      // 每位成員都必須符合跨場地、跨團體的每日上限與間隔規則。
      for (const entry of entries) {
        for (const member of entry.members) {
          const studentId = member.studentId.trim()

          if (!studentId) continue

          const semesterPoints = violationPoints.filter(
            (point) => point.studentId === studentId && point.date >= semesterStart,
          ).length
          if (semesterPoints >= 2) {
            memberErrors.push('成員 ' + studentId + ' 本學期已累積 2 點，暫停預約資格。')
          }

          const previousSlots = activeRegistrations
            .filter((registration) =>
              getMembers(registration).some(
                (existingMember) =>
                  existingMember.studentId.trim() === studentId,
              ),
            )
            .map((registration) => registration.slot)

          const otherSelectedSlots = entries
            .filter((other) =>
              other.members.some(
                (otherMember) =>
                  otherMember.studentId.trim() === studentId,
              ),
            )
            .map((other) => other.slot)

          const existingSameDayCount = previousSlots.filter(
            (slot) => slot.date === entry.slot.date,
          ).length

          const selectedSameDayCount = otherSelectedSlots.filter(
            (slot) => slot.date === entry.slot.date,
          ).length

          if (
            existingSameDayCount + selectedSameDayCount > 5
          ) {
            memberErrors.push(
              `成員 ${studentId} 當日的預約登記不可超過 5 筆。`,
            )
          }

          const hasGapConflict = [
            ...previousSlots,
            ...otherSelectedSlots.filter(
              (slot) =>
                slotKey(slot) !== slotKey(entry.slot),
            ),
          ].some((slot) =>
            violatesMemberGap(slot, entry.slot),
          )

          if (hasGapConflict) {
            memberErrors.push(
              `成員 ${studentId} 的預約時段必須至少間隔一個完整時段。`,
            )
          }
        }
      }

      if (memberErrors.length) {
        return {
          ok: false,
          errors: [...new Set(memberErrors)],
        }
      }

      const stamp = `${now.date} ${String(
        Math.floor(now.minutes / 60),
      ).padStart(2, '0')}:${String(
        now.minutes % 60,
      ).padStart(2, '0')}`

      const created: Registration[] = entries.map(
        (entry, index) => ({
          id: `r-${user.id}-${Date.now()}-${index}`,
          userId: user.id,
          slot: entry.slot,
          members: entry.members.map((member) => ({
            studentId: member.studentId.trim(),
            name: member.name.trim(),
          })),
          contactEmail: contactEmail.trim(),
          status: 'pending',
          createdAt: stamp,
        }),
      )

      setAllRegistrations((previous) => [
        ...created,
        ...previous,
      ])

      return { ok: true, errors: [] }
    },
    [user, now, allRegistrations, closures, violationPoints],
  )

  const updateMine = React.useCallback(
    (
      id: string,
      patch: (registration: Registration) => Registration,
    ) => {
      if (!user) return

      setAllRegistrations((previous) =>
        previous.map((registration) =>
          registration.id === id &&
          registration.userId === user.id
            ? patch(registration)
            : registration,
        ),
      )
    },
    [user],
  )

  const value: DemoStore = {
    now,
    user,
    isAdmin,
    allRegistrations,
    registrations,
    closures,
    loginAs,
    logout: () => setUser(null),
    loginAdmin: () => setIsAdmin(true),
    logoutAdmin: () => setIsAdmin(false),

    submitRegistration,

    cancelRegistration: (id) => {
      if (!user) return
      const target = allRegistrations.find((registration) => registration.id === id && registration.userId === user.id)
      if (!target || (target.status !== 'pending' && target.status !== 'won')) return
      const wasWon = target.status === 'won'
      const stamp = now
        ? `${now.date} ${String(Math.floor(now.minutes / 60)).padStart(2, '0')}:${String(now.minutes % 60).padStart(2, '0')}`
        : new Date().toISOString()
      setAllRegistrations((previous) => previous.map((registration) => registration.id === id ? { ...registration, status: 'cancelled', cancelledAt: stamp, cancellationPoint: wasWon } : registration))
      if (wasWon) {
        setViolationPoints((previous) => previous.some((point) => point.id === `cancel-${id}`) ? previous : [{ id: `cancel-${id}`, studentId: user.studentId, name: user.name, date: stamp.slice(0, 10), reservationId: id, reason: '取消已中籤預約', admin: '系統', source: 'cancellation' }, ...previous])
      }
    },

    violationPoints,
    addAbsencePoints: (records) => setViolationPoints((previous) => [...records.map((record, index) => ({ ...record, id: `absence-${Date.now()}-${index}-${record.reservationId}`, source: 'absence' as const })), ...previous]),
    deleteViolationPoint: (id) => setViolationPoints((previous) => previous.filter((point) => point.id !== id)),

    retryEmail: (id) =>
      updateMine(id, (registration) => ({
        ...registration,
        emailStatus: 'queued',
        emailError: undefined,
      })),

    saveClosure: (closure) =>
      setClosures((previous) =>
        previous.some((item) => item.id === closure.id)
          ? previous.map((item) =>
              item.id === closure.id ? closure : item,
            )
          : [closure, ...previous],
      ),

    deleteClosure: (id) =>
      setClosures((previous) =>
        previous.filter((closure) => closure.id !== id),
      ),
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useDemoStore(): DemoStore {
  const context = React.useContext(Ctx)

  if (!context) {
    throw new Error(
      'useDemoStore must be used inside DemoStoreProvider',
    )
  }

  return context
}
