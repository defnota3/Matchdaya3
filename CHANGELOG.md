# Changelog

## 2026-12-16 — Phase 1 foundation
- Next.js + TypeScript + Tailwind project, Supabase schema with row-level security.
- News ingestion pipeline: 14 RSS feeds (EN/ES/IT/FR/DE), retries, per-source health tracking, ingest run log.
- Classification (competitions, clubs, watchlist players, labels, confirmation status), story dedupe, editorial scoring with reasons.
- Newsroom dashboard: status strip, Record Today lineup, Overnight, Newsdesk tabs + league filters + search, Trending, Player watch, Source health, revolving ticker.
- Owner passcode login, cron secret, GitHub Actions 30-minute scheduler (cron-job.org recommended for 10-minute updates).
- 12 unit tests (parser, classifier, dedupe, scoring, PT overnight window).
- Not yet verified: live feed fetching from production (sandbox network blocked the feeds).
