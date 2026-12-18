import { ArrowRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { VENUES, type VenueId } from '@/lib/booking-rules'
import { cdn } from '@/lib/image'
import { SectionHeading } from './RulesSection'

export function VenuesSection({ onPick }: { onPick: (id: VenueId) => void }) {
  return (
    <section id="venues" className="mx-auto max-w-content px-4 pt-24 sm:px-6">
      <SectionHeading
        title="場地介紹"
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
                <h3 className="text-2xl font-black">{v.name}</h3>
              </div>
            </div>
            <div className="space-y-5 p-6">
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
