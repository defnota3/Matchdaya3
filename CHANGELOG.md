# Changelog

## 2026-12-16 — English translation
- Non-English headlines/summaries translated by DeepL API Free before classification; originals kept and shown; monthly cap 450k chars.
- "Fetch news now" button, scheduler status, page-level passcode check.

## 2026-12-16 — Photos, speakers, setup diagnostics
- Story cards show the article photo plus headshots/crests (Wikipedia/Wikimedia, cached monthly, linked to source & licence).
- Detects who is speaking in a headline ("X says…", "X: '…'", "'…' – X") and highlights them.
- Sample-data banner now lists which database settings were found/missing; accepts all Supabase key names.

## 2026-12-16 — Live scores
- Scores strip under the ticker: live matches first (minute, HT), results, upcoming kickoffs in PT, competition filters, stale warning.
- football-data.org free tier: EPL, La Liga, Serie A, Bundesliga, Ligue 1, UCL, World Cup, Euros, Championship, Eredivisie, Primeira Liga, Brasileirão.

## 2026-12-16 — Zero-config setup
- App now sets itself up: creates tables, generates secrets, and schedules 10-minute news updates in Supabase (pg_cron).
- First visit asks the owner to choose a passcode (hashed); no environment variables to enter by hand.
- Removed GitHub Actions / Vercel cron schedulers and manual SQL step.
- Tested against Postgres 16: setup, concurrent first visits, passcode claim protection, login, cron auth.

## 2026-12-16 — Phase 1 foundation
- Next.js + TypeScript + Tailwind project, Supabase schema with row-level security.
- News ingestion pipeline: 14 RSS feeds (EN/ES/IT/FR/DE), retries, per-source health tracking, ingest run log.
- Classification (competitions, clubs, watchlist players, labels, confirmation status), story dedupe, editorial scoring with reasons.
- Newsroom dashboard: status strip, Record Today lineup, Overnight, Newsdesk tabs + league filters + search, Trending, Player watch, Source health, revolving ticker.
- Owner passcode login, cron secret.
- 12 unit tests (parser, classifier, dedupe, scoring, PT overnight window).
- Not yet verified: live feed fetching from production (sandbox network blocked the feeds).
