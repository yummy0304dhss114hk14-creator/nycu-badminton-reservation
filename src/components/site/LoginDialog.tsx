import { FlaskConical, GraduationCap } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { track } from '@/lib/analytics'
import { useDemoStore } from '@/lib/demo-store'
import { DEMO_STUDENTS } from '@/lib/fixtures'

export function LoginDialog({
  open,
  onOpenChange,
  onLoggedIn,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onLoggedIn?: () => void
}) {
  const { loginAs, now } = useDemoStore()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1.5rem)] max-w-[28rem] max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex min-w-0 items-center gap-2 pr-8 text-base leading-snug sm:text-lg">
            <GraduationCap className="size-5 shrink-0 text-primary" /> <span className="min-w-0 break-words">登入預約系統</span>
          </DialogTitle>
          <DialogDescription className="break-words text-left leading-relaxed [overflow-wrap:anywhere]">
            校園單一登入（NYCU Portal）尚未串接。請選擇一個展示用學生帳號測試完整預約流程。
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-w-0 items-start gap-2 rounded-xl bg-warning-soft px-3 py-2.5 text-xs leading-relaxed text-foreground/80 [overflow-wrap:anywhere]">
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          展示模式帳號：資料僅存在此瀏覽器分頁，重新整理後會重設。
        </div>

        <div className="grid gap-2.5">
          {DEMO_STUDENTS.map((s) => (
            <button
              key={s.id}
              type="button"
              disabled={!now}
              onClick={() => {
                loginAs(s.id)
                track('login_demo', { account: s.studentId })
                toast.success(`歡迎，${s.name}！`, {
                  description: '已以展示帳號登入，可以開始登記場次。',
                })
                onOpenChange(false)
                onLoggedIn?.()
              }}
              className="group flex w-full min-w-0 items-center gap-3 rounded-2xl border bg-card p-3 text-left transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <span className="flex size-11 items-center justify-center rounded-full bg-secondary text-lg font-bold text-primary">
                {s.name.slice(0, 1)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block min-w-0 break-words font-semibold [overflow-wrap:anywhere]">
                  {s.name}
                  <span className="ml-1 inline-block text-xs font-normal text-muted-foreground">
                    {s.studentId}
                  </span>
                </span>
                <span className="block break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">
                  {s.department}・{s.email}
                </span>
              </span>
              <span className="text-sm font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                登入 →
              </span>
            </button>
          ))}
        </div>
        <Button className="w-full whitespace-normal" variant="ghost" onClick={() => onOpenChange(false)}>
          先逛逛，稍後再登入
        </Button>
      </DialogContent>
    </Dialog>
  )
}
