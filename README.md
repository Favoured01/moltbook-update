# Reliable Agency — Caregiver Timesheet & Scheduling

A mobile-first web app that replaces paper timesheets for Reliable Agency's caregivers across Regency Park and Royalton, with Zelle-ready payroll reconciliation.

## Stack

- **Next.js 16** (App Router, TypeScript) + Tailwind CSS v4
- **Prisma + SQLite** for data (swap the `DATABASE_URL` in `.env` for Postgres/MySQL in production — the schema is standard Prisma and needs no changes)
- Signed HTTP-only cookie sessions (`jose`) — two roles: **Admin** and **Caregiver**

## Getting started

```bash
npm install
cp .env.example .env   # set a real SESSION_SECRET before deploying
npm run db:push        # creates the SQLite database from the schema
npm run db:seed        # creates the two facilities, an admin login, and a demo caregiver
npm run dev
```

The seed script prints the admin email/password and the demo caregiver's PIN to the console — use those to sign in at `/login`.

## Everyday scripts

- `npm run dev` — local dev server
- `npm run build` / `npm run start` — production build/run
- `npm run db:push` — sync the SQLite schema after editing `prisma/schema.prisma`
- `npm run db:seed` — re-run the seed (safe to run again; it upserts facilities and skips existing users)
- `npm run db:reset` — **destructive**: wipes and rebuilds the local dev database, then reseeds

## How it's organized

- `src/app/caregiver/*` — caregiver-facing screens (clock in/out, breaks, schedule, open shifts, my pay)
- `src/app/admin/*` — admin screens (shifts, timesheets, payroll, caregivers, facilities, audit log)
- `src/app/api/*` — route handlers backing both sides
- `src/lib/timesheet.ts` — clock-in/out and meal-break logic, including auto-capped break overage
- `src/lib/hours.ts` — hours calculation, rounding, and overtime flagging (all configurable via the `Settings` table)
- `src/lib/rates.ts` — per-caregiver rate history (never rewrites past payroll when a rate changes)
- `src/lib/payroll.ts` — pay-period generation, summary, and mark-as-paid
- `src/lib/audit.ts` — audit log writer used for rate changes, manual time corrections, shift reassignment, and payroll actions

## Notes on the design

- **Facility-first**: every list (shifts, timesheets, open-shift board) can be filtered by facility, and caregivers only see open shifts at facilities they're assigned to.
- **First-come shift claims** are enforced with a guarded `UPDATE ... WHERE status = 'OPEN'` so two caregivers tapping "Claim" at the same moment can't both win.
- **Overtime is flagged, not calculated** — daily and weekly thresholds (default 8h/40h) just raise a badge for admin review, per the spec.
- **Manual time corrections require a reason** and are written to the audit log; a timesheet that's already been marked paid can no longer be edited.
- CSV export is available from the Payroll page for each pay period.

## Out of scope (v1)

GPS/geofenced clock-in, automated tax withholding/1099/W-2 generation, full payroll/accounting integration, and a caregiver shift-swap marketplace are intentionally not built — see the product brief for rationale.
