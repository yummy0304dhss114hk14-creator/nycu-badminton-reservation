# NYCU BADMINTON｜交大羽球場線上預約系統

Course project: online lottery reservation system for the NYCU Multi-purpose Gymnasium (6 courts) and East Badminton Courts (5 courts).

**Tech:** TanStack Start (React 19, Vite 8), Tailwind CSS 4, shadcn/ui, deployed on Netlify.

## Run locally
```bash
pnpm install
netlify dev   # or: npm run dev
```
Demo student accounts are selectable from the login dialog. Admin demo: `admin@demo` / `demo1234` at `/admin`.

## Environment variables
- `VITE_GA_MEASUREMENT_ID` (optional) — GA4 is loaded only when set.

## Status / roadmap
Demo mode: data lives in the browser tab only. Database, server-side validation, scheduled lottery, real login and email notifications are still to build — see `PLAN.md`.
