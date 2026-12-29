# BUILT BY BADRDEEN — Cloudflare Production Deployment Runbook

Follow these steps to provision Cloudflare infrastructure, configure security secrets, and deploy **BUILT BY BADRDEEN** to production.

---

## 1. Authenticate Wrangler / Cloudflare CLI

```bash
npx wrangler login
# Or in CI/headless environments:
# export CLOUDFLARE_API_TOKEN="<your-token>"
# export CLOUDFLARE_ACCOUNT_ID="<your-account-id>"
```

## 2. Create D1 Database and R2 Bucket

```bash
# Create production D1 database
npx wrangler d1 create built-by-badrdeen-db

# Create production R2 bucket
npx wrangler r2 bucket create built-by-badrdeen-media
```

Copy the returned D1 `database_id` into:
- `wrangler.jsonc` (`d1_databases[0].database_id`), AND
- `cloudflare.config.ts` (or export `CLOUDFLARE_D1_ID="<database-id>"` before building/deploying).

## 3. Apply Remote D1 Migrations

```bash
npm run db:migrate:remote
```

This creates all 15 tables (`books`, `book_categories`, `book_category_relations`, `projects`, `project_categories`, `project_images`, `skills`, `skill_categories`, `project_skill_relations`, `professional_profiles`, `contact_submissions`, `project_feedback`, `site_settings`, `media_assets`, `analytics_events`) and inserts verified default settings and hidden admin profile placeholders.

## 4. Configure Cloudflare Zero Trust Access (Admin Protection)

1. Open **Cloudflare Zero Trust → Access → Applications → Add an application → Self-hosted**.
2. Protect paths on your production domain:
   - `https://<your-domain>/admin*`
   - `https://<your-domain>/api/admin/*`
3. Create an **Allow** policy restricted to your explicit owner email address(es).
4. Copy:
   - Your Access Team Domain (`<team>.cloudflareaccess.com`) → set `CF_ACCESS_TEAM_DOMAIN`
   - Your Application Audience (**AUD**) Tag → set `CF_ACCESS_AUD`

## 5. Configure Cloudflare Turnstile (Contact Form Protection)

1. Open **Cloudflare Dashboard → Turnstile → Add widget**.
2. Add your production domain (`builtbybadrdeen.com`).
3. Copy:
   - **Site Key** → set `TURNSTILE_SITE_KEY`
   - **Secret Key** → store as a Cloudflare secret (`TURNSTILE_SECRET_KEY`)

## 6. Set Cloudflare Worker Secrets (Never Commit to Git)

```bash
npx wrangler secret put ADMIN_ALLOWED_EMAILS
# Example value: owner@builtbybadrdeen.com (comma-separated for multiple admins)

npx wrangler secret put RESEND_API_KEY
# Value from https://resend.com/api-keys

npx wrangler secret put TURNSTILE_SECRET_KEY
# Value from Cloudflare Turnstile widget settings
```

## 7. Build & Deploy to Cloudflare Workers

Set your production non-secret vars (either directly in `cloudflare.config.ts` or via environment variables during build):

```bash
export SITE_URL="https://builtbybadrdeen.com"
export CLOUDFLARE_D1_ID="<your-d1-database-id>"
export CF_ACCESS_TEAM_DOMAIN="<your-team>.cloudflareaccess.com"
export CF_ACCESS_AUD="<your-access-aud-tag>"
export TURNSTILE_SITE_KEY="<your-turnstile-site-key>"

npm run deploy
```

Attach your custom domain (`builtbybadrdeen.com`) in **Cloudflare Dashboard → Workers & Pages → built-by-badrdeen → Settings → Domains & Routes**.

## 8. Post-Deployment Verification Checklist

1. **Health & Security**:
   - `GET https://<domain>/api/health` returns `200` with `"environment":"production"` and all bindings `true`.
   - `GET https://<domain>/api/admin/me` without Access JWT returns `401 Unauthorized` + `Cache-Control: no-store`.
   - `GET https://<domain>/robots.txt` blocks `/admin` and `/api/`.
2. **Admin CMS & Settings**:
   - Sign into `https://<domain>/admin` via Cloudflare Zero Trust Access.
   - Open **Admin → Settings** and configure your private `contact_recipient_email` and verified Resend `contact_sender_email`.
   - Open **Admin → Expertise → Professional Profile** to replace and publish owner profile placeholders whenever ready.
3. **Contact & Email Flow**:
   - Submit a test note on `https://<domain>/connect?source=business-card` with Turnstile completed.
   - Confirm HTTP `201` ("email notification has been sent"), delivery in your inbox, and entry in **Admin → Messages** with `source: business-card`.
4. **QR Attribution & Analytics**:
   - Visit `/?source=car` → `/library` → `/workshop` → `/expertise`.
   - Confirm events and source attribution appear under **Admin → Dashboard Overview → Privacy-First Analytics**.
