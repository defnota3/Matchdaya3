# Matchday A3 Newsroom

Private editorial command center for the Matchday A3 football TikTok brand. It pulls football news from trusted outlets every 10 minutes, groups duplicate reports, labels what's confirmed vs rumour, scores each story for content potential, and shows you the 2–3 videos to make today.

See **ROADMAP.md** for progress, **EDITORIAL.md** for the scoring model, **SOURCES.md** for data sources.

## Setup — 3 steps, no keys to copy

1. **GitHub:** create a private repo named `matchday-a3` (github.com/new). Claude pushes the code.
2. **Vercel:** at vercel.com/new, sign in with GitHub, import `matchday-a3`, click **Deploy**.
   Then in the project: **Storage → Create → Supabase** (free), connect it to the project, and **Redeploy**.
   Vercel creates the Supabase account/database and fills in every setting automatically.
3. **Open your site** and choose your passcode. Do this right after deploying — the first person to open the site sets the passcode.

**Optional — live scores (2 min):** register free at football-data.org, copy the API token from the email, and add it in Vercel → Settings → Environment Variables as `FOOTBALL_DATA_API_KEY`, then Redeploy.

**Optional — English translation (free):** sign up for DeepL API Free (deepl.com/pro-api, choose Free), copy the key from your account page, add it in Vercel as `DEEPL_API_KEY`, then Redeploy.

That's it. On first visit the app automatically:
- creates its database tables (`src/lib/schema.ts`),
- generates its own secret keys (stored in the database, never shown or typed),
- schedules itself to fetch news **every 10 minutes**, 24/7, inside Supabase (pg_cron) — no browser, computer or Claude chat needed.

### Local development
```bash
cp .env.example .env.local   # optional — see comments inside
npm install
npm run dev                  # http://localhost:3000
npm test
```
Without Supabase values the dashboard runs in clearly labelled **sample-data mode**.
Trigger ingestion locally: `curl -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/cron/ingest` (set `CRON_SECRET` in `.env.local`)

## Estimated monthly cost
| Item | Plan | Cost |
|---|---|---|
| Vercel | Hobby | $0 |
| Supabase | Free (500 MB DB) | $0 |
| Scheduler | Supabase pg_cron (built in) | $0 |
| RSS feeds | Public | $0 |
| **Phase 1 total** | | **$0** |
| Later, needs your approval: Anthropic API (AI analysis/scripts) | pay-as-you-go | ~$5–20 |
| DeepL translation | API Free (500k chars/mo, capped at 450k) | $0 |
| Later: Resend email | Free 3,000/mo | $0 |
| Later, optional: API-Football Pro | | ~$19 |
