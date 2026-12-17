import * as React from 'react'

import {
  taipeiNow,
  validateRegistration,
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
  type Registration,
} from './fixtures'

/**
 * Demo-mode session store.
 *
 * Holds the signed-in demo account, registrations and closures in React
 * state for this browser tab only. The database/API milestone replaces
 * these actions with server calls (see PLAN.md); components only use the
 * hook below, so the swap stays local to this file.
 */
interface DemoStore {
  now: Clock | null
  user: DemoUser | null
  isAdmin: boolean
  registrations: Registration[]
  closures: Closure[]
  loginAs: (userId: string) => void
  logout: () => void
  loginAdmin: () => void
  logoutAdmin: () => void
  submitRegistration: (slots: SlotRef[]) => ValidationResult
  cancelRegistration: (id: string) => void
  retryEmail: (id: string) => void
  saveClosure: (closure: Closure) => void
  deleteClosure: (id: string) => void
}

const Ctx = React.createContext<DemoStore | null>(null)

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  const [now, setNow] = React.useState<Clock | null>(null)
  const [user, setUser] = React.useState<DemoUser | null>(null)
  const [isAdmin, setIsAdmin] = React.useState(false)
  const [byUser, setByUser] = React.useState<Record<string, Registration[]>>({})
  const [closures, setClosures] = React.useState<Closure[]>([])

  // Clock is read on the client only (avoids SSR hydration mismatch).
  React.useEffect(() => {
    const first = taipeiNow()
    setNow(first)
    setClosures(buildDemoClosures(first.date))
    const t = window.setInterval(() => setNow(taipeiNow()), 30_000)
    return () => window.clearInterval(t)
  }, [])

  const registrations = React.useMemo(
    () => (user ? (byUser[user.id] ?? []) : []),
    [byUser, user],
  )

  const loginAs = React.useCallback(
    (userId: string) => {
      const u = DEMO_STUDENTS.find((s) => s.id === userId)
      if (!u) return
      setUser(u)
      setByUser((prev) =>
        prev[u.id] || !now
          ? prev
          : { ...prev, [u.id]: buildDemoRegistrations(now, u.id) },
      )
    },
    [now],
  )

  const submitRegistration = React.useCallback(
    (slots: SlotRef[]): ValidationResult => {
      if (!user || !now)
        return { ok: false, errors: ['請先登入後再送出登記。'] }
      const existing = registrations
        .filter((r) => r.status === 'pending' || r.status === 'won')
        .map((r) => r.slot)
      // Same validation the registration API will run server-side.
      const result = validateRegistration({ selected: slots, existing, closures, now })
      if (!result.ok) return result
      const stamp = `${now.date} ${String(Math.floor(now.minutes / 60)).padStart(2, '0')}:${String(now.minutes % 60).padStart(2, '0')}`
      const created: Registration[] = slots.map((slot, i) => ({
        id: `r-${user.id}-${Date.now()}-${i}`,
        userId: user.id,
        slot,
        status: 'pending',
        createdAt: stamp,
      }))
      setByUser((prev) => ({
        ...prev,
        [user.id]: [...created, ...(prev[user.id] ?? [])],
      }))
      return result
    },
    [user, now, registrations, closures],
  )

  const updateMine = React.useCallback(
    (id: string, patch: (r: Registration) => Registration) => {
      if (!user) return
      setByUser((prev) => ({
        ...prev,
        [user.id]: (prev[user.id] ?? []).map((r) => (r.id === id ? patch(r) : r)),
      }))
    },
    [user],
  )

  const value: DemoStore = {
    now,
    user,
    isAdmin,
    registrations,
    closures,
    loginAs,
    logout: () => setUser(null),
    loginAdmin: () => setIsAdmin(true),
    logoutAdmin: () => setIsAdmin(false),
    submitRegistration,
    cancelRegistration: (id) =>
      updateMine(id, (r) => (r.status === 'pending' ? { ...r, status: 'cancelled' } : r)),
    retryEmail: (id) =>
      updateMine(id, (r) => ({ ...r, emailStatus: 'queued', emailError: undefined })),
    saveClosure: (closure) =>
      setClosures((prev) =>
        prev.some((c) => c.id === closure.id)
          ? prev.map((c) => (c.id === closure.id ? closure : c))
          : [closure, ...prev],
      ),
    deleteClosure: (id) => setClosures((prev) => prev.filter((c) => c.id !== id)),
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useDemoStore(): DemoStore {
  const ctx = React.useContext(Ctx)
  if (!ctx) throw new Error('useDemoStore must be used inside DemoStoreProvider')
  return ctx
}
