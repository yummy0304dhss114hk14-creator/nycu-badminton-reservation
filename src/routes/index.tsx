import * as React from 'react'
import { createFileRoute } from '@tanstack/react-router'

import { BookingSection } from '@/components/home/BookingSection'
import { Hero } from '@/components/home/Hero'
import { RecordsSection } from '@/components/home/RecordsSection'
import { RulesSection } from '@/components/home/RulesSection'
import { VenuesSection } from '@/components/home/VenuesSection'
import { SiteFooter } from '@/components/site/SiteFooter'
import { SiteHeader } from '@/components/site/SiteHeader'
import { track } from '@/lib/analytics'
import type { VenueId } from '@/lib/booking-rules'

export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  const [venueId, setVenueId] = React.useState<VenueId>('gym')

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main>
        <Hero />
        <RulesSection />
        <VenuesSection
          onPick={(id) => {
            setVenueId(id)
            track('select_venue', { venue: id, from: 'venue-card' })
            track('click_go_booking', { from: 'venue-card' })
            document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' })
          }}
        />
        <BookingSection venueId={venueId} onVenueChange={setVenueId} />
        <RecordsSection />
      </main>
      <SiteFooter />
    </div>
  )
}
