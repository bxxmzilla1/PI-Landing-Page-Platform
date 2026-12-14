# PI lead landing page + admin

Mobile-first personal injury quiz funnel, lead API and password-protected admin panel.
Next.js 15 (App Router), Tailwind, Prisma on Supabase Postgres, deployed on Vercel.

- `/` — the quiz (questions live in `lib/quiz.ts`)
- `/privacy`, `/terms` — rendered from `content/legal/*.md`
- `/admin` — leads, API keys, webhook, Meta Pixel/CAPI, OpenAI pixel, branding, blocked visitors
- `/api/v1/leads` — pull API for your platform (see [`docs/API.md`](docs/API.md))

## Environment variables

| Name | Required | What it is |
|------|----------|------------|
| `DATABASE_URL` | yes | Supabase **pooled** connection string (port 6543) with `?pgbouncer=true&connection_limit=1` |
| `DIRECT_URL` | yes | Supabase **direct/session** connection string (port 5432), used by migrations |
| `ADMIN_PASSWORD` | yes | Password for `/admin` |
| `SESSION_SECRET` | yes | 32+ random characters, signs the admin session cookie |
| `ENCRYPTION_KEY` | yes | Random string that encrypts the CAPI token and webhook secret. **Never change it after setup.** |
| `IPINFO_TOKEN` | no | Fallback state detection when Vercel's geo headers are missing |

Generate secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

## Setup and deploy

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
```

Create an empty repo on GitHub (no README), then:

```bash
git remote add origin https://github.com/YOUR-USER/YOUR-REPO.git
git branch -M main
git push -u origin main
```

### 2. Create the Supabase database

1. Create a project at [supabase.com](https://supabase.com). Save the database password.
2. Click **Connect** at the top of the project.
   - **Transaction pooler** (port 6543) → this is `DATABASE_URL`. Add `?pgbouncer=true&connection_limit=1` to the end.
   - **Session pooler** (port 5432) → this is `DIRECT_URL`. (The "Direct connection" string also works if your network supports IPv6.)
   - Replace `[YOUR-PASSWORD]` in both.
3. On your computer, copy `.env.example` to `.env` and fill in all the values.
4. Create the tables and the settings row:

```bash
npm install
npx prisma migrate deploy
npx prisma db seed
```

The migrations turn on Row Level Security for every table with no policies, so Supabase's public `anon` key can't read anything. Don't use Supabase Auth, Storage, or the service role key — this app doesn't need them.

### 3. Import into Vercel

1. In Vercel, **Add New → Project** and import the GitHub repo. Framework preset: Next.js. Leave build settings as default.
2. Under **Environment Variables**, add `DATABASE_URL`, `DIRECT_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `ENCRYPTION_KEY` (same values as your `.env`) and optionally `IPINFO_TOKEN`.
3. Deploy.

To change the admin password later: edit `ADMIN_PASSWORD` in Vercel → Settings → Environment Variables, then **Redeploy**. Existing admin sessions are logged out automatically.

### 4. Add your domain

Vercel → Project → **Settings → Domains** → add your domain and follow the DNS instructions.

### 5. Configure in the admin

Go to `https://YOUR-DOMAIN/admin` and log in.

1. **Branding:** brand name, color, call-back number. Save.
2. **API keys:** generate a key for your platform and copy it (shown once).
3. **Integrations → Platform webhook:** paste your platform's URL, save, click **Reveal** to copy the signing secret into your platform, then **Send test lead**.
4. **Integrations → Meta:** paste the Pixel ID and a Conversions API access token (Events Manager → your dataset → Settings → Generate access token). Add the test event code from Events Manager → Test events, save, and click **Send test event**. Once it shows up, **clear the test event code** and save, or live events will only appear under Test events.
5. Hand [`docs/API.md`](docs/API.md) to your platform's developer.

## Local development

```bash
npm install
cp .env.example .env   # fill it in (a separate Supabase project for dev is easiest)
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

Open http://localhost:3000 and http://localhost:3000/admin.

## How it works

**Quiz.** Six questions, then state, then contact. Edit text, answers, icons and which answers disqualify in `lib/quiz.ts`. The server re-checks every rule, so a tampered request can't skip screening.

**Disqualified visitors** get a row in Blocked with their IP and browser id. A visitor is turned away if their browser id or phone matches a row, or their IP matches a row from the last 30 days. The Blocked table is the only source of truth, so removing a row lets that visitor take the quiz again on their next page load. Disqualified answers are still saved as leads (no contact details) so you can see drop-off.

**Qualified leads** are saved, then sent to your webhook (signed, retried 3 times with backoff) and to Meta CAPI as a `Lead` event in the background. Duplicate phones within 30 days are rejected. Each lead stores the exact consent text, its version, timestamp, IP, user agent, page URL, UTM, `fbclid`, `_fbp` and `_fbc`.

**Consent text.** In `lib/consent.ts`. If you change the wording, bump `CONSENT_VERSION`.

**Legal pages.** Edit `content/legal/*.md`. `{{BRAND}}`, `{{SITE_URL}}`, `{{CALLBACK_PHONE}}` and `{{EFFECTIVE_DATE}}` are filled in at render time. When you edit them, update `LEGAL_EFFECTIVE_DATE` in `lib/legal.ts`.

**Meta.** The pixel loads only when a Pixel ID is set (no redeploy needed; settings are cached for up to 60 seconds). Browser events: `PageView`, `ViewContent` (Get started), `Lead`. `PageView` and `Lead` are also sent server-side with the same `event_id` for deduplication. Only hashed phone, first/last name, state and country plus `fbp`/`fbc`/IP/user agent go to Meta — never quiz answers.

**OpenAI (ChatGPT Ads) pixel and Conversions API.** Set the Pixel ID (and optionally the Conversions API key) in Integrations. The pixel loads `oaiq.min.js` and sends `page_viewed` on load and `lead_created` on a qualified submission. With a key, the server also sends `lead_created` with the same event ID (OpenAI deduplicates on Pixel ID + event name + ID), plus the pixel's `__oppref` click ID and `__obref` browser ID cookies, hashed phone and first/last name, state, IP and user agent. Never quiz answers. **Send test event** uses `validate_only`, so nothing is recorded. Debug mode logs SDK activity to the browser console.

**TrustedForm / Jornaya.** Search for `TrustedForm` in `components/Quiz.tsx` and `app/api/leads/route.ts` for where to add the certificate field.

**Security.** Admin password is compared in constant time, login is rate limited (5 tries per 15 minutes per IP), the session cookie is httpOnly, secure, SameSite=strict and signed. API keys are stored as SHA-256 hashes. A nonce-based Content Security Policy allows only this site plus `connect.facebook.net`, `www.facebook.com`, `bzrcdn.openai.com` and `bzr.openai.com`. `robots.txt` disallows `/admin` and `/api`.
