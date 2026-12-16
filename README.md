# Matchday A3 Newsroom

Private editorial command center for the Matchday A3 football TikTok brand. It pulls football news from trusted outlets every 10–30 minutes, groups duplicate reports, labels what's confirmed vs rumour, scores each story for content potential, and shows you the 2–3 videos to make today.

See **ROADMAP.md** for progress, **EDITORIAL.md** for the scoring model, **SOURCES.md** for data sources.

## Setup (about 20 minutes, all free)

### 1. Database — Supabase
1. Create a free project at supabase.com.
2. Open **SQL Editor**, paste `supabase/migrations/0001_init.sql`, run it.
3. **Project Settings → API**: copy the Project URL and the `service_role` key.

### 2. Hosting — Vercel
1. Import this GitHub repo at vercel.com/new.
2. Add environment variables (Settings → Environment Variables):
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
   - `CRON_SECRET` — a long random string
   - `DASHBOARD_PASSWORD` — your login passcode
   - `AUTH_SECRET` — another long random string
3. Deploy. Note your URL, e.g. `https://matchday-a3.vercel.app`.

### 3. Automatic updates (site can be closed)
**a. GitHub Actions — every 30 min (backup, free):** Repo → Settings → Secrets and variables → Actions → add `APP_URL` (your Vercel URL) and `CRON_SECRET` (same value as Vercel). Then Actions → **Ingest news** → **Run workflow** to fetch the first batch.

**b. cron-job.org — every 10 min (recommended, free):** create a job for `https://YOUR-APP/api/cron/ingest`, schedule every 10 minutes, and under Advanced add the header `Authorization: Bearer YOUR_CRON_SECRET`.

Open the site and check **Source health**.

### Local development
```bash
cp .env.example .env.local   # fill in values
npm install
npm run dev                  # http://localhost:3000
npm test
```
Without Supabase values the dashboard runs in clearly labelled **sample-data mode**.
Trigger ingestion locally: `curl -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/cron/ingest`

## Estimated monthly cost
| Item | Plan | Cost |
|---|---|---|
| Vercel | Hobby | $0 |
| Supabase | Free (500 MB DB) | $0 |
| GitHub Actions scheduler | ~1,440 of 2,000 free min/mo (private repo) | $0 |
| cron-job.org | Free | $0 |
| RSS feeds | Public | $0 |
| **Phase 1 total** | | **$0** |
| Later, needs your approval: Anthropic API (AI analysis/scripts) | pay-as-you-go | ~$5–20 |
| Later: Resend email | Free 3,000/mo | $0 |
| Later, optional: API-Football Pro | | ~$19 |
