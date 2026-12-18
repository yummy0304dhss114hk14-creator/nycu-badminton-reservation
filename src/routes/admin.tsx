import * as React from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  CalendarOff,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  MapPinned,
  ShieldCheck,
  Shuffle,
  Users,
} from 'lucide-react'

import { AdminLogin } from '@/components/admin/AdminLogin'
import { AdminOverview } from '@/components/admin/AdminOverview'
import { ClosureAdmin } from '@/components/admin/ClosureAdmin'
import { LotteryAdmin } from '@/components/admin/LotteryAdmin'
import { RosterAdmin } from '@/components/admin/RosterAdmin'
import { VenueAdmin } from '@/components/admin/VenueAdmin'
import { Logo } from '@/components/site/Logo'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { track } from '@/lib/analytics'
import { useDemoStore } from '@/lib/demo-store'
import { DEMO_ADMIN } from '@/lib/fixtures'

export const Route = createFileRoute('/admin')({
  head: () => ({ meta: [{ title: '管理員後台｜NYCU BADMINTON' }] }),
  component: AdminPage,
})

const TABS = [
  { id: 'roster', label: '名單與計點', icon: Users },
  { id: 'overview', label: '管理員首頁', icon: LayoutDashboard },
  { id: 'venues', label: '場地管理', icon: MapPinned },
  { id: 'closures', label: '封場／長期借用', icon: CalendarOff },
  { id: 'lottery', label: '抽籤管理', icon: Shuffle },
] as const

function AdminPage() {
  const { isAdmin, logoutAdmin, now } = useDemoStore()
  const [tab, setTab] = React.useState<string>('roster')

  React.useEffect(() => {
    if (isAdmin) track('admin_view', { tab })
  }, [isAdmin, tab])

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,oklch(0.96_0.02_252)_0%,var(--background)_320px)]">
      <header className="border-b bg-navy text-white">
        <div className="bg-black/20">
          <p className="mx-auto flex max-w-content items-center justify-center gap-2 px-4 py-1.5 text-xs sm:px-6">
            <FlaskConical className="size-3.5 text-sky" aria-hidden />
            <strong>展示模式</strong>：管理員帳號與所有後台資料為展示資料，變更只保留在此分頁，尚未寫入資料庫。
          </p>
        </div>
        <div className="mx-auto flex h-16 max-w-content items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo inverted />
            <span className="hidden rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-widest sm:inline-flex sm:items-center sm:gap-1.5">
              <ShieldCheck className="size-3.5" /> ADMIN
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" className="text-white hover:bg-white/10 hover:text-white">
              <Link to="/">
                <ArrowLeft /> <span className="hidden sm:inline">回學生端</span>
              </Link>
            </Button>
            {isAdmin && (
              <Button
                variant="outline"
                className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
                onClick={logoutAdmin}
              >
                <LogOut /> <span className="hidden sm:inline">登出</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-content px-4 py-10 sm:px-6">
        {!now ? (
          <Skeleton className="h-96 w-full rounded-3xl" />
        ) : !isAdmin ? (
          <AdminLogin />
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-display text-sm font-bold tracking-[0.3em] text-primary/70 uppercase">
                  Admin console
                </p>
                <h1 className="text-3xl font-black tracking-tight">羽球場管理後台</h1>
              </div>
              <p className="text-sm text-muted-foreground">登入身分：{DEMO_ADMIN.name}</p>
            </div>
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="mb-6 h-auto w-full flex-wrap justify-start gap-1 rounded-2xl bg-card p-1.5 shadow-sm sm:w-auto">
                {TABS.map((t) => (
                  <TabsTrigger
                    key={t.id}
                    value={t.id}
                    className="gap-1.5 rounded-xl px-4 py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                  >
                    <t.icon className="size-4" /> {t.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              <TabsContent value="overview">
                <AdminOverview onNavigate={setTab} />
              </TabsContent>
              <TabsContent value="venues">
                <VenueAdmin />
              </TabsContent>
              <TabsContent value="closures">
                <ClosureAdmin />
              </TabsContent>
              <TabsContent value="lottery">
                <LotteryAdmin />
              </TabsContent>
              <TabsContent value="roster">
                <RosterAdmin />
              </TabsContent>
            </Tabs>
          </>
        )}
      </main>
    </div>
  )
}
