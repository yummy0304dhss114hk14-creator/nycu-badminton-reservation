/**
 * GA4 hook-up point.
 *
 * The gtag script is only injected when VITE_GA_MEASUREMENT_ID is set at
 * build time (see src/routes/__root.tsx). Without it, `track` is a no-op,
 * so no Measurement ID is ever invented.
 */
export const GA_MEASUREMENT_ID: string | undefined =
  import.meta.env.VITE_GA_MEASUREMENT_ID || undefined

type GtagFn = (...args: unknown[]) => void

export type AnalyticsEvent =
  | 'click_go_booking'
  | 'click_view_rules'
  | 'select_venue'
  | 'select_date'
  | 'select_slot'
  | 'begin_registration'
  | 'submit_registration'
  | 'registration_blocked'
  | 'login_demo'
  | 'admin_view'

export function track(event: AnalyticsEvent, params: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return
  const gtag = (window as unknown as { gtag?: GtagFn }).gtag
  if (gtag) gtag('event', event, params)
}

export function gaBootstrapScript(id: string): string {
  return `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(id)});`
}
