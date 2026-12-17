# NYCU BADMINTON — Plan

1. ✅ Site visuals and homepage (hero, rules as text, venue intro, footer)
2. ✅ Student venue / date / court / slot selection
3. ✅ Five-slot limit and cross-venue interval rule (shared rules module `src/lib/booking-rules.ts`)
4. 🟡 Registration and records — UI flow, confirmation, validation, cancel, filters done in demo mode (browser-tab state). Real lottery engine not built yet.
5. 🟡 Admin console (`/admin`) — overview, venues, closures (weekly repeat), lottery views done on demo data.
6. ⬜ Email notification — Netlify Function + email provider (key in env var), notification log, retry, de-duplication.
7. ⬜ Database and permissions — Netlify Database tables (users, venues, courts, slots, registrations, lottery results, closures, email log, admins); server functions re-run `validateRegistration`; real login (Netlify Identity / campus SSO) with admin role.
8. 🟡 GA4 — hook ready (`VITE_GA_MEASUREMENT_ID`, events in `src/lib/analytics.ts`); needs an ID.

Next: milestone 7 (database + server validation), then scheduled lottery functions (00:00 advance draw, every :30 same-day draw, idempotent), then milestone 6.
