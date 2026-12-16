-- Matchday A3 Newsroom — initial schema (Phase 1)
-- Run in Supabase SQL editor or via `supabase db push`.

create extension if not exists pgcrypto;

create table if not exists sources (
  id text primary key,
  name text not null,
  url text not null,
  tier smallint not null,
  language text not null,
  enabled boolean not null default true,
  last_attempt_at timestamptz,
  last_success_at timestamptz,
  last_error text,
  consecutive_failures int not null default 0,
  last_item_count int
);

create table if not exists stories (
  id uuid primary key default gen_random_uuid(),
  headline text not null,
  summary text,
  image_url text,
  competitions text[] not null default '{}',
  clubs text[] not null default '{}',
  people text[] not null default '{}',
  labels text[] not null default '{}',
  category text not null,
  confirmation text not null,
  first_seen_at timestamptz not null default now(),
  last_updated_at timestamptz not null default now(),
  outlet_count int not null default 1,
  article_count int not null default 1,
  best_tier smallint not null default 3,
  score int not null default 0,
  score_tier text not null default 'low',
  score_detail jsonb not null default '{}',
  trend text not null default 'rising',
  urgency text not null default 'Optional',
  editorial_override boolean not null default false,
  status text not null default 'active' check (status in ('active','saved','dismissed','archived','in_production')),
  is_sample boolean not null default false
);
create index if not exists stories_recent_idx on stories (last_updated_at desc);
create index if not exists stories_score_idx on stories (score desc);
create index if not exists stories_competitions_idx on stories using gin (competitions);
create index if not exists stories_people_idx on stories using gin (people);

create table if not exists articles (
  id uuid primary key default gen_random_uuid(),
  story_id uuid references stories(id) on delete cascade,
  source_id text references sources(id),
  url text not null unique,
  title text not null,
  summary text,
  image_url text,
  published_at timestamptz,
  fetched_at timestamptz not null default now(),
  language text
);
create index if not exists articles_story_idx on articles (story_id);

create table if not exists ingest_runs (
  id bigserial primary key,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  sources_ok int, sources_failed int, new_articles int, new_stories int,
  error text
);

create table if not exists watchlist (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('player','manager','club','competition','personality','journalist')),
  name text not null,
  aliases text[] not null default '{}',
  priority smallint not null default 2, -- 1 high, 2 normal, 3 low
  active boolean not null default true,
  unique (kind, name)
);

create table if not exists settings (
  key text primary key,
  value jsonb not null
);
insert into settings (key, value) values
  ('briefing', '{"time":"07:00","timezone":"America/Los_Angeles","email":true,"push":false}'),
  ('alerts', '{"score_threshold":85,"max_per_hour":3}')
on conflict (key) do nothing;

-- Lock everything down: only the server (service role key) reads/writes.
alter table sources enable row level security;
alter table stories enable row level security;
alter table articles enable row level security;
alter table ingest_runs enable row level security;
alter table watchlist enable row level security;
alter table settings enable row level security;
