# Coffee Meetup Calicut — Event Registration

Single-event registration and payment website for **Coffee Meetup Calicut** (**Organised by Kinford School of Guidance**), deployed at `meetup.kinfordschool.com`.

## Tech Stack

- **Framework:** Next.js 15 (App Router), TypeScript, Tailwind CSS v4
- **Database:** Supabase (Postgres with RLS enabled and atomic advisory-lock seat reservation)
- **Payments:** Cashfree Payment Gateway (Drop-in JS Checkout + Server-side Orders + Signed Webhook)
- **Admin Auth:** `jose` signed `httpOnly` `sameSite=strict` session cookies + IP rate limiting
- **Hosting:** Render (Web Service)

## 1. Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your credentials:
   ```bash
   cp .env.example .env.local
   ```
3. Edit event details, pricing, venue, and contact info in [`src/config/event.ts`](src/config/event.ts).
4. Start the dev server:
   ```bash
   npm run dev
   ```

## 2. Environment Variables

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public URL without trailing slash (e.g. `https://meetup.kinfordschool.com`) |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server-only, never expose client-side) |
| `CASHFREE_APP_ID` | Cashfree Payment Gateway App ID |
| `CASHFREE_SECRET_KEY` | Cashfree Payment Gateway Secret Key |
| `CASHFREE_ENV` | `sandbox` or `production` |
| `ADMIN_PASSWORD` | Password for `/admin/login` (never hardcode in code) |
| `ADMIN_SESSION_SECRET` | Random secret (>= 16 chars, recommended 32+ chars) for signing admin cookies |

## 3. Supabase SQL Migration

1. Open your Supabase project → **SQL Editor**.
2. Paste and run the contents of [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql).
3. This creates:
   - The `public.registrations` table with RLS enabled and **no public policies**.
   - `get_seat_counts(p_max_seats)` to expire stale 10-minute holds and return live seat counts.
   - `reserve_registration_seat(...)` using `pg_advisory_xact_lock` so two concurrent checkouts cannot claim the last seat.

## 4. Cashfree Webhook Configuration

In your **Cashfree Merchant Dashboard → Developers → Webhooks**:

- **Webhook URL:** `https://meetup.kinfordschool.com/api/cashfree/webhook`
- **Events:** Enable `PAYMENT_SUCCESS_WEBHOOK`, `PAYMENT_FAILED_WEBHOOK`, and `PAYMENT_USER_DROPPED_WEBHOOK`.
- **Signature Verification:** Verified server-side using `x-webhook-signature` and `x-webhook-timestamp` with `CASHFREE_SECRET_KEY`.

## 5. Deploy on Render

1. Push this repository to GitHub/GitLab.
2. In Render, click **New → Web Service** and connect the repository.
3. Configure:
   - **Runtime:** Node
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm run start`
4. Add all environment variables from `.env.example` under **Environment** (set `CASHFREE_ENV=production` and `NEXT_PUBLIC_SITE_URL=https://meetup.kinfordschool.com`).
5. Add custom domain `meetup.kinfordschool.com` in Render **Settings → Custom Domains** and update your DNS records.

## Scripts

- `npm run dev` — Local development server
- `npm run lint` — ESLint check
- `npx tsc --noEmit` — TypeScript typecheck
- `npm run build` — Production build
