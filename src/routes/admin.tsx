import * as React from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  ExternalLink,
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

const TAB_DESCRIPTIONS: Record<string, string> = {
  roster: '依場次檢視預約成員，勾選缺席者即可批次計點。',
  overview: '掌握每日場地使用、抽籤進度與封場資訊。',
  venues: '管理球場基本資料與各場地開放設定。',
  closures: '設定封場、課程及長期借用時段，並註明原因。',
  lottery: '查看各場次登記狀況並執行抽籤作業。',
}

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
    <div className="admin-page min-h-screen min-w-0 overflow-x-hidden bg-[linear-gradient(180deg,oklch(0.96_0.02_252)_0%,var(--background)_320px)]">
      <header className="border-b bg-navy text-white">
        <div className="bg-black/20">
          <p className="mx-auto flex max-w-content flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-2 text-center text-[11px] leading-relaxed sm:px-6 sm:text-xs">
            <FlaskConical className="size-3.5 shrink-0 text-sky" aria-hidden />
            <strong className="shrink-0">展示模式</strong>
            <span className="min-w-0">管理員帳號與後台資料皆為展示資料，變更僅保留於此瀏覽器，尚未寫入資料庫。</span>
          </p>
        </div>
        <div className="mx-auto flex min-h-16 max-w-content flex-wrap items-center justify-between gap-2 px-3 py-2 sm:flex-nowrap sm:gap-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/" hash="top" aria-label="返回預約網站首頁" className="rounded-md transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80">
              <Logo inverted />
            </Link>
            <span className="hidden rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-widest sm:inline-flex sm:items-center sm:gap-1.5">
              <ShieldCheck className="size-3.5" /> ADMIN
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white">
              <a href="https://yummy0304dhss114hk14-creator.github.io/nycu-badminton-reservation/" target="_blank" rel="noreferrer">
                <ExternalLink /> <span className="hidden sm:inline">開啟預約網站</span>
              </a>
            </Button>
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

      <main className="mx-auto min-w-0 max-w-content px-3 py-5 sm:px-6 sm:py-10">
        {!now ? (
          <Skeleton className="h-96 w-full rounded-3xl" />
        ) : !isAdmin ? (
          <AdminLogin />
        ) : (
          <>
            <div className="mb-6 flex min-w-0 flex-col items-start gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0 w-full">
                <p className="font-display text-xs font-bold tracking-[0.22em] text-primary/70 uppercase sm:text-sm sm:tracking-[0.3em]">
                  Admin console
                </p>
                <h1 className="mt-1 break-words text-2xl font-black leading-tight tracking-tight sm:text-3xl">羽球場管理後台</h1>
                <p className="mt-2 max-w-2xl break-words text-sm leading-relaxed text-muted-foreground">{TAB_DESCRIPTIONS[tab] ?? '管理羽球場預約與場地資訊。'}</p>
              </div>
              <p className="w-fit max-w-full break-words rounded-full bg-card px-3 py-2 text-xs leading-relaxed text-muted-foreground sm:shrink-0 sm:text-sm">登入身分：{DEMO_ADMIN.name}</p>
            </div>
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="!grid !h-auto !w-full !min-w-0 grid-cols-2 gap-2 rounded-2xl bg-card p-2 shadow-sm sm:!flex sm:!w-auto sm:flex-wrap sm:justify-start sm:gap-1">
                {TABS.map((t) => (
                  <TabsTrigger
                    key={t.id}
                    value={t.id}
                    className="!flex !h-auto min-h-[58px] min-w-0 flex-col items-center justify-center gap-1 whitespace-normal rounded-xl px-1.5 py-2 text-center text-[12px] leading-snug [overflow-wrap:anywhere] sm:min-h-10 sm:flex-row sm:gap-1.5 sm:px-4 sm:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                  >
                    <t.icon className="size-4 shrink-0" />
                    <span className="block min-w-0 whitespace-normal break-words">{t.label}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
              <TabsContent value="overview" className="min-w-0">
                <AdminOverview onNavigate={setTab} />
              </TabsContent>
              <TabsContent value="venues" className="min-w-0">
                <VenueAdmin />
              </TabsContent>
              <TabsContent value="closures" className="min-w-0">
                <ClosureAdmin />
              </TabsContent>
              <TabsContent value="lottery" className="min-w-0">
                <LotteryAdmin />
              </TabsContent>
              <TabsContent value="roster" className="min-w-0">
                <RosterAdmin />
              </TabsContent>
            </Tabs>
          </>
        )}
      </main>
    </div>
  )
}
