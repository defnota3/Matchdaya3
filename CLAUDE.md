# CLAUDE.md — Matchday A3 Newsroom

Permanent instructions for every Claude Code session on this project. Read this, then ROADMAP.md, before doing anything.

## What this is
An automated football newsroom for **Matchday A3**, an independent, personality-driven football TikTok brand.
Goal: help the owner publish **2–3 TikToks/day, 5–7 days/week** by doing the research, ranking stories, and drafting content.
It is an editorial decision tool, not a news aggregator. The full original brief is summarised across EDITORIAL.md, SOURCES.md and ROADMAP.md — keep them current.

## The owner
- Works from iPhone and MacBook. Every session must leave the repo committed and pushed, with ROADMAP.md and CHANGELOG.md updated.
- Has ADHD: information hierarchy matters. Opening the dashboard must answer within seconds:
  1. What happened overnight? 2. What's trending? 3. What's worth discussing? 4. Which 2–3 videos today? 5. Anything urgent?
  Use progressive disclosure (collapsed cards, tabs, expandable details). Never add clutter to the top of the page.
- Communicate in plain language. Avoid jargon.
- Lives in Los Angeles: **all user-facing times in Pacific Time**. Store UTC.

## Non-negotiable integrity rules
- Never fabricate news, quotes, stats, or engagement metrics. Never present an estimate as a measurement.
- Every story links to its original sources with timestamps.
- Label confirmation status: confirmed / credible report / rumour / speculation / unverified. "Confirmed" requires a tier-1 outlet or an official announcement.
- Never hard-code a player's current club; affiliations come from live data.
- When data is missing or stale, show it as unavailable/stale. Sample data must be visibly labelled (`is_sample`, SAMPLE banner).
- Don't claim an integration/automation works until it has been tested end to end.
- Only use official APIs, RSS feeds and authorised integrations. Respect platform terms. No scraping of X/TikTok/Instagram.
- Don't copy other creators' scripts, wording or personality (the brief cites @guapmotion as inspiration only).

## Cost rules
Owner decision (2026-12-16): **no paid services**. Use free tiers only (DeepL Free for translation, football-data.org free for scores). Ask before proposing anything paid.
Prefer free tiers. Before adding any paid service: explain why, list free alternatives, estimate monthly cost, list rate limits, and **get the owner's approval**. Keep the cost table in README.md current. Minimise AI calls (cache, only analyse stories above a score threshold, dedupe first).

## Security
- Secrets only in env vars (Vercel / `.env.local`). Never in client code or git. `.env.example` lists names only.
- `SUPABASE_SERVICE_ROLE_KEY` is used only in server code (`src/lib/db.ts` imports `server-only`). RLS is enabled on every table with no public policies.
- `/api/cron/*` requires `Authorization: Bearer <cron_secret>` (generated, stored in `app_secrets`). Everything else requires the owner session cookie (`src/middleware.ts`). Passcode is scrypt-hashed.

## Stack & layout
Next.js 15 (App Router, TS) · Tailwind v4 · Supabase Postgres (via Vercel integration) · Vercel · Supabase pg_cron scheduler · Vitest.
The owner should never have to copy keys or run SQL: `src/lib/setup.ts` creates tables, secrets and the schedule. Keep it that way — schema changes go in `src/lib/schema.ts` and must be idempotent.
- `src/lib/sources.ts` source registry (RSS) · `rss.ts` parser/fetch with retries · `classify.ts` entities/labels/confirmation · `dedupe.ts` story clustering · `score.ts` editorial score · `ingest.ts` pipeline · `queries.ts` dashboard reads
- `src/components/` Newsroom, StoryCard, Ticker · `schema.ts` + `setup.ts` self-setup · `tests/` unit tests + fixtures
- Commands: `npm run dev`, `npm test`, `npm run build`, `npm run lint`

## Working agreement
- Work phase by phase (ROADMAP.md). Test each phase before moving on. `npm test` and `npm run build` must pass before committing.
- Meaningful commits. Update CHANGELOG.md and tick ROADMAP.md items in the same commit.
- Visual identity: dark charcoal/black, electric-lime accent (#c6ff3d), red for urgent, Barlow Condensed display + Inter body. Broadcast feel, original — never copy ESPN/Sky/Bloomberg UI or branding.
