# BUILT BY BADRDEEN

> *Curiosity is good. Building is better.*

Personal brand, creative technology studio, and Cloudflare-backed content management system built with **React**, **TypeScript**, **Vite**, **Tailwind CSS v4**, **shadcn/ui**, **Motion for React**, **Lucide**, **Hono**, **Cloudflare Workers with Static Assets**, **Cloudflare D1**, **Cloudflare R2**, **Cloudflare Zero Trust Access**, **Cloudflare Turnstile**, and **Resend**.

---

## Architecture

- **Frontend (`src/`)**: Responsive editorial-technology React 19 SPA with adaptive Warm Ivory (`#F6F4EF`) and Deep Ink (`#0B1220`) sections, self-hosted Manrope, Inter, and IBM Plex Mono typography, and code-split lazy-loaded `/admin/*` CMS modules.
- **Worker API (`worker/`)**: Hono application running on Cloudflare Workers with Static Assets:
  - `/api/public/*` — Read-only public endpoints strictly filtering `publication_status = 'published'` (and `visibility = 'public'` / `is_placeholder = 0`).
  - `/api/admin/*` — Server-side Cloudflare Zero Trust Access RS256 JWT + `ADMIN_ALLOWED_EMAILS` allowlist enforced on every route.
  - `/api/contact` — Zod validation, honeypot, SHA-256 IP sliding-window rate limiting, Cloudflare Turnstile verification, D1 storage (`contact_submissions` + `project_feedback`), and Resend email notifications with honest delivery states.
  - `/api/analytics/event` — Privacy-first allowlisted event tracking (no PII, no cookies) with `?source=car|linkedin|business-card|book` QR attribution.
  - `/media/:id` — Serves non-archived R2 media assets validated on upload via binary magic bytes.
  - `/sitemap.xml` & `/robots.txt` — Dynamic XML sitemap reflecting published books and projects while disallowing `/admin` and `/api`.
- **Database (`migrations/`)**: 15 Cloudflare D1 SQLite tables across `0001_initial_schema.sql`, `0002_default_settings.sql`, and `0003_analytics_events.sql`.

---

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy the local secrets template (never commit `.dev.vars`):
   ```bash
   cp .dev.vars.example .dev.vars
   ```
3. Apply local D1 migrations:
   ```bash
   npm run db:migrate:local
   ```
4. Start the Vite + Cloudflare Workers dev server:
   ```bash
   npm run dev
   ```
5. Run typecheck, tests, and production build:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

---

## Production Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the complete step-by-step Cloudflare provisioning, Zero Trust Access, Turnstile, Resend, and deployment runbook.
