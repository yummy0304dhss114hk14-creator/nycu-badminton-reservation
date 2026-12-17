import * as React from 'react'
import { Link } from '@tanstack/react-router'
import { FlaskConical, LogOut, Menu, ShieldCheck, UserRound } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useDemoStore } from '@/lib/demo-store'
import { Logo } from './Logo'
import { LoginDialog } from './LoginDialog'

const NAV = [
  { label: '首頁', hash: 'top' },
  { label: '預約場地', hash: 'booking' },
  { label: '預約紀錄', hash: 'records' },
  { label: '預約規則', hash: 'rules' },
] as const

export function DemoBanner() {
  return (
    <div className="bg-navy text-white">
      <div className="mx-auto flex max-w-content items-center justify-center gap-2 px-4 py-1.5 text-center text-xs sm:px-6">
        <FlaskConical className="size-3.5 shrink-0 text-sky" aria-hidden />
        <span>
          <strong className="font-semibold">展示模式</strong>
          ：登入、登記與封場資料目前只保存在此瀏覽器分頁；資料庫、校園單一登入與 Email
          通知尚未串接。
        </span>
      </div>
    </div>
  )
}

export function SiteHeader() {
  const { user, logout } = useDemoStore()
  const [loginOpen, setLoginOpen] = React.useState(false)
  const [menuOpen, setMenuOpen] = React.useState(false)

  return (
    <header className="sticky top-0 z-40">
      <DemoBanner />
      <div className="border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-content items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" hash="top" aria-label="NYCU BADMINTON 首頁">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="主要導覽">
            {NAV.map((item) => (
              <Link
                key={item.hash}
                to="/"
                hash={item.hash}
                className="rounded-full px-3.5 py-2 text-sm font-medium text-foreground/75 transition-colors hover:bg-accent hover:text-accent-foreground motion-reduce:transition-none"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/admin"
              className="ml-1 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium text-foreground/75 transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <ShieldCheck className="size-4" aria-hidden />
              管理員登入
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="rounded-full pl-1.5">
                    <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                      {user.name.slice(0, 1)}
                    </span>
                    <span className="hidden sm:inline">{user.name}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuLabel>
                    <div className="font-semibold">{user.name}</div>
                    <div className="text-xs font-normal text-muted-foreground">
                      {user.studentId}・{user.department}
                    </div>
                    <div className="truncate text-xs font-normal text-muted-foreground">
                      {user.email}
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/" hash="records">
                      <UserRound /> 我的預約紀錄
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={logout}>
                    <LogOut /> 登出展示帳號
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button className="rounded-full" onClick={() => setLoginOpen(true)}>
                <UserRound /> 登入
              </Button>
            )}

            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="開啟選單">
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <SheetHeader>
                  <SheetTitle>選單</SheetTitle>
                  <SheetDescription>NYCU BADMINTON 交大羽球場線上預約系統</SheetDescription>
                </SheetHeader>
                <nav className="flex flex-col gap-1 px-4" aria-label="行動版導覽">
                  {NAV.map((item) => (
                    <Link
                      key={item.hash}
                      to="/"
                      hash={item.hash}
                      onClick={() => setMenuOpen(false)}
                      className="rounded-xl px-3 py-3 text-base font-medium hover:bg-accent"
                    >
                      {item.label}
                    </Link>
                  ))}
                  <Link
                    to="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-3 text-base font-medium hover:bg-accent"
                  >
                    <ShieldCheck className="size-4" /> 管理員登入
                  </Link>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
      <LoginDialog open={loginOpen} onOpenChange={setLoginOpen} />
    </header>
  )
}
