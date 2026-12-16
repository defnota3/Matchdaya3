# Roadmap

Legend: [x] done & tested · [~] built, needs production test · [ ] to do

## Architecture (decided)
- **Vercel** hosts the Next.js app (free Hobby plan).
- **Supabase Postgres** stores sources, stories, articles, runs, watchlist, settings (free tier: 500 MB).
- **Supabase pg_cron + pg_net** call `/api/cron/ingest` every 10 min, 24/7 — scheduled automatically by the app on first run (`src/lib/setup.ts`). Keeps the newsroom updating with the site closed.
- **Self-setup:** tables, secrets and schedule are created by the app; the owner only sets a passcode. Vercel's Supabase integration supplies the connection settings.
- No Claude conversation, browser tab or personal computer needs to be on.

## Phase 1 — Newsroom foundation
- [x] Project docs (CLAUDE, README, ROADMAP, SOURCES, EDITORIAL, CHANGELOG, .env.example)
- [x] Database schema with RLS, applied automatically (`src/lib/schema.ts`) — tested on Postgres 16
- [x] First-run passcode setup, auto-generated secrets, setup race lock — tested
- [~] Auto-scheduled 10-minute ingestion via pg_cron (needs Supabase to verify)
- [x] RSS/Atom parser with retries + timeouts (unit-tested on sample feeds)
- [~] Live ingestion from 14 feeds (needs first production run — sandbox could not reach the feeds)
- [x] Entity detection: competitions, priority clubs, watchlist players
- [x] Confirmation labels (confirmed / credible / rumour / speculation / unverified)
- [x] Story deduplication into developing stories with all supporting sources
- [x] Rule-based editorial score with reasons, component bars, confidence, trend, urgency (Phase 2 preview)
- [x] Dashboard: status strip (5 questions), Record Today lineup, Overnight, Newsdesk tabs, league filters, search, Trending, Player watch, Source health
- [x] Revolving ticker: pause, prev/next, click-to-open, breaking/confirmed/developing flags, auto-refresh every 2 min
- [x] Story actions: save, dismiss, archive, send to production, must-cover override
- [x] Owner passcode login (scrypt-hashed); cron endpoint secret
- [x] Mobile + desktop layout checked
- [ ] **Owner setup:** GitHub repo, Vercel import + Supabase integration, choose passcode (see README)
- [ ] Verify each feed in Source health; fix any failing URLs
- [~] Article photos + people headshots/club crests (Wikipedia) + speaker detection — needs production to verify images load
- [~] Live scores strip + fixtures in PT (football-data.org; refresh every 60s while open, every 10 min otherwise) — needs owner's free key to verify
- [ ] Paid add-on for UEL/UECL/Saudi/MLS/Libertadores/AFCON scores (needs approval)

## Phase 2 — Editorial intelligence
- [ ] AI analysis for stories scoring ≥60: why it matters, why people are talking, debate angles, translation (cached per story version)
- [ ] Watchlist management UI (add/remove/prioritise players, managers, clubs, competitions) backed by `watchlist` table
- [ ] Club affiliations from live data (API-Football squads), not hard-coded
- [ ] Reddit + YouTube + Google News signals → measured momentum; label "Going viral"/"Emerging trend"
- [ ] Conflicting-report detection inside a story
- [ ] "Underreported" detection (high significance, low coverage)

## Phase 3 — Automation
- [ ] 7:00 AM PT morning briefing page + email (Resend), configurable time/channels; new vs previously-reported separation
- [ ] Priority alerts (score threshold, priority players, sackings, records) with grouping and hourly cap
- [ ] Web push notifications (PWA)
- [ ] Ingestion failure alerting

## Phase 4 — Content production
- [ ] Content pipeline board (New → … → Published → Archived)
- [ ] AI script pack: 3 hooks, talking point, background, perspectives, opinion angle, counterarguments, stats, 30–90s script, visuals, caption, hashtags, window, discussion question
- [ ] Notes, script editor, copy caption, references, actual publish time
- [ ] Daily checklist, weekly calendar, 2–3/day target tracking, pillar distribution (weekly/monthly)

## Phase 5 — Performance intelligence
- [ ] TikTok analytics: CSV import + manual entry (Display API if approved)
- [ ] Performance by player/club/league/category/time/hook style
- [ ] Feed results back into audience-relevance scoring

## Phase 6 — Testing & deployment
- [ ] Data accuracy checks, scheduled automation tests, real email/push delivery tests, production deploy
