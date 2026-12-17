import * as React from 'react'
import { FlaskConical, KeyRound, Loader2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useDemoStore } from '@/lib/demo-store'
import { DEMO_ADMIN } from '@/lib/fixtures'

const DEMO_PASSWORD = 'demo1234'

export function AdminLogin() {
  const { loginAdmin } = useDemoStore()
  const [account, setAccount] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    await new Promise((r) => setTimeout(r, 500))
    setLoading(false)
    if (account.trim() !== DEMO_ADMIN.account || password !== DEMO_PASSWORD) {
      setError('帳號或密碼錯誤。展示模式請使用下方提供的測試帳號。')
      return
    }
    loginAdmin()
    toast.success('已登入管理員後台（展示模式）')
  }

  return (
    <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border bg-card shadow-[0_30px_60px_-30px_oklch(0.4_0.12_260/0.45)] md:grid-cols-2">
      <div className="relative hidden bg-gradient-to-br from-primary to-navy p-10 text-white md:block">
        <ShieldCheck className="size-10 text-sky" />
        <h1 className="mt-6 text-3xl font-black">管理員登入</h1>
        <p className="mt-3 text-sm leading-relaxed text-white/75">
          場地、封場、抽籤與通知管理。管理員權限與學生帳號分開，後台不與學生預約介面混用。
        </p>
        <ul className="mt-8 space-y-2 text-sm text-white/80">
          <li>・查看每日登記與抽籤狀況</li>
          <li>・設定體育課、校隊練習等封場時段</li>
          <li>・檢視抽籤紀錄與 Email 寄送狀態</li>
        </ul>
      </div>
      <form onSubmit={submit} className="space-y-5 p-8 sm:p-10" noValidate>
        <div className="md:hidden">
          <h1 className="text-2xl font-black">管理員登入</h1>
        </div>
        <div className="flex items-start gap-2 rounded-xl bg-warning-soft px-3 py-2.5 text-xs leading-relaxed">
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          <span>
            展示模式測試帳號：<code className="font-semibold">{DEMO_ADMIN.account}</code>／密碼{' '}
            <code className="font-semibold">{DEMO_PASSWORD}</code>
            。正式版將改由伺服器端驗證管理員角色。
          </span>
        </div>
        <div className="space-y-2">
          <Label htmlFor="admin-account">管理員帳號</Label>
          <Input
            id="admin-account"
            autoComplete="username"
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            aria-invalid={!!error}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="admin-password">密碼</Label>
          <Input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!error}
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-col gap-2">
          <Button type="submit" size="lg" className="rounded-full" disabled={loading}>
            {loading ? <Loader2 className="animate-spin" /> : <KeyRound />} 登入後台
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setAccount(DEMO_ADMIN.account)
              setPassword(DEMO_PASSWORD)
            }}
          >
            填入測試帳號
          </Button>
        </div>
      </form>
    </div>
  )
}
