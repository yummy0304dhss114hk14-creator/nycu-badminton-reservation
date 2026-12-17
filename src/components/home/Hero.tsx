import { ArrowDown, CalendarCheck2, Clock3, Sparkles } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { track } from '@/lib/analytics'
import {
  HOURS,
  SAME_DAY_LEAD_MINUTES,
  minutesLabel,
} from '@/lib/booking-rules'
import { useDemoStore } from '@/lib/demo-store'
import { cdn } from '@/lib/image'

function useNextDraw(): string {
  const { now } = useDemoStore()
  if (!now) return '—'
  const next = HOURS.map((h) => h * 60 - SAME_DAY_LEAD_MINUTES).find(
    (m) => m > now.minutes,
  )
  return next !== undefined ? `今日 ${minutesLabel(next)}` : '明日 00:00'
}

export function Hero() {
  const nextDraw = useNextDraw()

  return (
    <section id="top" className="relative isolate overflow-hidden">
      <img
        src={cdn('/img/hero-court.jpg', 1600)}
        alt="室內羽球場地板上的羽毛球與球拍（示意照片）"
        className="absolute inset-0 -z-20 size-full object-cover"
        fetchPriority="high"
      />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(105deg,oklch(0.22_0.09_262/0.94)_0%,oklch(0.32_0.14_259/0.82)_45%,oklch(0.4_0.15_255/0.35)_100%)]" />
      <div className="absolute -right-24 -bottom-32 -z-10 size-[28rem] rounded-full bg-sky/30 blur-3xl" />

      <div className="mx-auto grid max-w-content items-end gap-10 px-4 pt-20 pb-16 sm:px-6 md:pt-28 md:pb-24 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="text-white">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-medium tracking-[0.2em] backdrop-blur">
            <Sparkles className="size-3.5 text-sky" aria-hidden />
            NYCU BADMINTON
          </p>
          <h1 className="text-4xl leading-tight font-black tracking-tight sm:text-5xl md:text-6xl">
            交大羽球場
            <br />
            線上預約系統
          </h1>
          <p className="mt-5 font-display text-2xl font-bold italic text-sky sm:text-3xl">
            預約你的下一場球賽。
          </p>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/75">
            綜合球館與東區羽球場共 11 面球場，提前一天與當天即時兩種抽籤，公平透明，中籤即時通知。
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              asChild
              size="lg"
              className="h-12 rounded-full bg-white px-7 text-base font-bold text-primary shadow-lg shadow-black/20 hover:bg-white/90"
            >
              <a href="#booking" onClick={() => track('click_go_booking', { from: 'hero' })}>
                <CalendarCheck2 /> 前往預約
              </a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 rounded-full border-white/40 bg-white/5 px-7 text-base text-white backdrop-blur hover:bg-white/15 hover:text-white"
            >
              <a href="#rules" onClick={() => track('click_view_rules', { from: 'hero' })}>
                <ArrowDown /> 查看預約規則
              </a>
            </Button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
          {[
            { k: '開放球場', v: '11 面', d: '綜合球館 6・東區 5' },
            { k: '每日時段', v: '15 個', d: '08:00 – 23:00 每小時' },
            { k: '下一次即時抽籤', v: nextDraw, d: '場次開始前 30 分鐘', icon: true },
          ].map((s) => (
            <div
              key={s.k}
              className="rounded-2xl border border-white/15 bg-white/10 p-4 text-white shadow-xl shadow-black/10 backdrop-blur-md"
            >
              <div className="flex items-center gap-1.5 text-xs tracking-wider text-white/65">
                {s.icon && <Clock3 className="size-3.5" aria-hidden />}
                {s.k}
              </div>
              <div className="mt-1 font-display text-3xl font-bold">{s.v}</div>
              <div className="text-xs text-white/60">{s.d}</div>
            </div>
          ))}
        </div>
      </div>
      <span className="absolute right-3 bottom-3 rounded-full bg-black/35 px-2.5 py-1 text-[10px] text-white/70">
        示意照片
      </span>
    </section>
  )
}
