import { ArrowRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { GROUP_LABEL, VENUES, courtLabel, type Venue, type VenueId } from '@/lib/booking-rules'
import { cdn } from '@/lib/image'
import { cn } from '@/lib/utils'
import { SectionHeading } from './RulesSection'

// Admin page also uses these visual helpers; keep them exported without
// rendering them in the simplified public venue cards.
export function CourtStrip({ venue, size = 'md' }: { venue: Venue; size?: 'sm' | 'md' }) {
  return (
    <div className="flex gap-1.5" aria-label={`${venue.name}球場分組`}>
      {venue.courts.map((c) => (
        <div
          key={c.number}
          title={`${courtLabel(c.number)} 場・${GROUP_LABEL[c.group]}`}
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
    <section id="venues" className="mx-auto max-w-content px-3 pt-16 sm:px-6 sm:pt-24">
      <SectionHeading title="場地介紹" />
      <div className="grid gap-6 md:grid-cols-2">
        {VENUES.map((v) => (
          <article
            key={v.id}
            className="group overflow-hidden rounded-3xl border bg-card shadow-[0_10px_30px_-18px_oklch(0.4_0.12_260/0.35)]"
          >
            <div className="relative aspect-[16/9] overflow-hidden">
              <img
                src={v.image.startsWith('http') ? v.image : cdn(v.image, 900)}
                alt={`${v.name}場地照片`}
                loading="lazy"
                className="size-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-navy/10 to-transparent" />
              <div className="absolute bottom-4 left-5 text-white">
                <h3 className="text-xl font-black sm:text-2xl">{v.name}</h3>
              </div>
            </div>
            <div className="space-y-4 p-4 sm:space-y-5 sm:p-6">
              <p className="text-[15px] leading-relaxed text-foreground/80">{v.description}</p>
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
