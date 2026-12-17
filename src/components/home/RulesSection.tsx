import { ScrollText } from 'lucide-react'

import { GAP_EXAMPLE, RULE_ARTICLES, RULES_PREAMBLE } from '@/content/rules'
import { cn } from '@/lib/utils'

const NUM = ['一', '二', '三', '四', '五', '六', '七', '八']

export function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: string
  description?: string
}) {
  return (
    <div className="mb-10 max-w-reading">
      <p className="font-display text-sm font-bold tracking-[0.3em] text-primary/70 uppercase">
        {eyebrow}
      </p>
      <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{title}</h2>
      {description && (
        <p className="mt-3 leading-relaxed text-muted-foreground">{description}</p>
      )}
    </div>
  )
}

export function RulesSection() {
  return (
    <section id="rules" className="mx-auto max-w-content px-4 pt-24 sm:px-6">
      <SectionHeading eyebrow="Booking Rules" title="正式預約規則" description={RULES_PREAMBLE} />

      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <nav aria-label="規則目錄" className="hidden lg:block">
          <ol className="sticky top-32 space-y-1 border-l-2 border-border pl-4 text-sm">
            {RULE_ARTICLES.map((a, i) => (
              <li key={a.id}>
                <a
                  href={`#rule-${a.id}`}
                  className="block py-1.5 text-muted-foreground transition-colors hover:text-primary"
                >
                  第{NUM[i]}條・{a.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="space-y-5">
          {RULE_ARTICLES.map((a, i) => (
            <article
              key={a.id}
              id={`rule-${a.id}`}
              className={cn(
                'rounded-3xl border bg-card p-6 shadow-[0_1px_2px_oklch(0.4_0.1_260/0.04),0_8px_24px_-12px_oklch(0.4_0.1_260/0.12)] sm:p-8',
                a.id === 'gap' && 'border-primary/30 ring-4 ring-primary/5',
              )}
            >
              <header className="mb-4 flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary font-display text-lg font-bold text-primary-foreground">
                  {i + 1}
                </span>
                <h3 className="text-xl font-bold">
                  第{NUM[i]}條　{a.title}
                  {a.id === 'gap' && (
                    <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 align-middle text-xs font-semibold text-primary">
                      最重要
                    </span>
                  )}
                </h3>
              </header>
              <ol className="space-y-2.5 text-[15px] leading-relaxed text-foreground/85">
                {a.items.map((item, j) => (
                  <li key={j} className="flex gap-3">
                    <span className="mt-0.5 shrink-0 font-display font-bold text-primary/70">
                      {i + 1}.{j + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>

              {a.id === 'groups' && <GroupTable />}
              {a.id === 'gap' && <GapExample />}
            </article>
          ))}
          <p className="flex items-center gap-2 px-2 text-xs text-muted-foreground">
            <ScrollText className="size-4" aria-hidden />
            本規則以本頁文字為準，如有修訂將另行公告。
          </p>
        </div>
      </div>
    </section>
  )
}

function GroupTable() {
  const rows = [
    ['綜合球館', 6, 3, 3],
    ['東區羽球場', 5, 3, 2],
  ] as const
  return (
    <div className="mt-6 overflow-x-auto rounded-2xl border">
      <table className="w-full min-w-[480px] text-sm">
        <thead className="bg-secondary text-secondary-foreground">
          <tr>
            <th className="px-4 py-3 text-left font-semibold">場地</th>
            <th className="px-4 py-3 text-right font-semibold">總球場數</th>
            <th className="px-4 py-3 text-right font-semibold">提前一天抽籤組</th>
            <th className="px-4 py-3 text-right font-semibold">當天即時抽籤組</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, total, adv, same]) => (
            <tr key={name} className="border-t">
              <td className="px-4 py-3 font-medium">{name}</td>
              <td className="px-4 py-3 text-right">{total} 面</td>
              <td className="px-4 py-3 text-right">{adv} 面</td>
              <td className="px-4 py-3 text-right">{same} 面</td>
            </tr>
          ))}
          <tr className="border-t bg-muted/60 font-semibold">
            <td className="px-4 py-3">合計</td>
            <td className="px-4 py-3 text-right">11 面</td>
            <td className="px-4 py-3 text-right">6 面</td>
            <td className="px-4 py-3 text-right">5 面</td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

function GapExample() {
  return (
    <div className="mt-6 rounded-2xl bg-secondary/60 p-4 sm:p-5">
      <p className="mb-3 text-sm font-semibold text-secondary-foreground">範例</p>
      <div className="grid gap-2 sm:grid-cols-4">
        {GAP_EXAMPLE.map((e) => (
          <div
            key={e.slot}
            className={cn(
              'rounded-xl border px-3 py-2.5 text-sm',
              e.tone === 'picked' && 'border-primary bg-primary text-primary-foreground',
              e.tone === 'blocked' &&
                'border-dashed bg-muted text-muted-foreground',
              e.tone === 'ok' && 'border-primary/30 bg-card text-primary',
            )}
          >
            <div className="font-display text-base font-bold">{e.slot}</div>
            <div className="text-xs opacity-85">{e.state}</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        跨場地同步：選擇綜合球館 08:00–09:00 後，東區羽球場 09:00–10:00 亦同時不可選擇，反之亦然。
      </p>
    </div>
  )
}
