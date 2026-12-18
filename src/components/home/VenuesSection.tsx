import { ArrowRight, MapPin } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { GROUP_LABEL, VENUES, courtLabel, type Venue, type VenueId } from '@/lib/booking-rules'
import { cdn } from '@/lib/image'
import { cn } from '@/lib/utils'
import { SectionHeading } from './RulesSection'

export function CourtStrip({ venue, size = 'md' }: { venue: Venue; size?: 'sm' | 'md' }) {
  return (
    <div className="flex gap-1.5" aria-label={`${venue.name}球場分組`}>
      {venue.courts.map((c) => (
        <div
          key={c.number}
          title={`${courtLabel(c.number)} 面・${GROUP_LABEL[c.group]}`}
          className={cn(
            'relative flex flex-1 items-center justify-center rounded-md border-2 font-display font-bold',
            size === 'md' ? 'h-14 text-lg' : 'h-9 text-sm',
            c.group === 'advance'
              ? 'border-primary/60 bg-primary/10 text-primary'
              : 'border-sky bg-sky/15 text-[oklch(0.45_0.12_235)]',
          )}
        >
          <span className="absolute inset-x-0 top-1/2 h-px bg-current opacity-30" />
          <span className="relative bg-transparent px-1">{courtLabel(c.number)}</span>
        </div>
      ))}
    </div>
  )
}

export function GroupLegend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span className="size-3 rounded-sm border-2 border-primary/60 bg-primary/10" />
        提前一天抽籤組（使用日 00:00 抽籤）
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-3 rounded-sm border-2 border-sky bg-sky/15" />
        當天即時抽籤組（開場前 30 分鐘抽籤）
      </span>
    </div>
  )
}

export function VenuesSection({ onPick }: { onPick: (id: VenueId) => void }) {
  return (
    <section id="venues" className="mx-auto max-w-content px-4 pt-24 sm:px-6">
      <SectionHeading
        eyebrow="Venues"
        title="場地介紹"
        description="兩個場地各自分組。球場編號決定抽籤方式，登記時可直接選擇想要的球場。"
      />
      <div className="grid gap-6 md:grid-cols-2">
        {VENUES.map((v) => (
          <article
            key={v.id}
            className="group overflow-hidden rounded-3xl border bg-card shadow-[0_10px_30px_-18px_oklch(0.4_0.12_260/0.35)]"
          >
            <div className="relative aspect-[16/9] overflow-hidden">
              <img
                src={cdn(v.image, 900)}
                alt={`${v.name}示意照片`}
                loading="lazy"
                className="size-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-navy/10 to-transparent" />
              <div className="absolute bottom-4 left-5 text-white">
                <p className="font-display text-sm font-semibold tracking-[0.2em] text-white/75 uppercase">
                  {v.enName}
                </p>
                <h3 className="text-2xl font-black">{v.name}</h3>
              </div>
              <span className="absolute top-3 right-3 rounded-full bg-black/35 px-2.5 py-1 text-[10px] text-white/80">
                示意照片
              </span>
            </div>
            <div className="space-y-5 p-6">
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="size-4 text-primary" aria-hidden /> {v.location}
              </p>
              <p className="text-[15px] leading-relaxed text-foreground/80">{v.description}</p>
              <div className="flex flex-wrap gap-2">
                {v.features.map((f) => (
                  <span
                    key={f}
                    className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground"
                  >
                    {f}
                  </span>
                ))}
              </div>
              <div className="space-y-2">
                <CourtStrip venue={v} />
                <GroupLegend />
              </div>
              <Button className="w-full rounded-full" size="lg" onClick={() => onPick(v.id)}>
                預約{v.name} <ArrowRight />
              </Button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
