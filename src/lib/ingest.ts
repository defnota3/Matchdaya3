import "server-only";
import { db } from "./db";
import { SOURCES, type Source } from "./sources";
import { fetchFeed, type FeedItem } from "./rss";
import { classify } from "./classify";
import { findMatch } from "./dedupe";
import { scoreStory } from "./score";
import { CLUBS } from "./taxonomy";
import { ensureEntityImages } from "./images";
import { backfillTranslations, toEnglish } from "./translate";
import type { StoryRow } from "./types";

const MAX_ITEM_AGE_H = 72;
const uniq = <T,>(a: T[]) => [...new Set(a)];

export type IngestReport = { sourcesOk: number; sourcesFailed: { id: string; error: string }[]; newArticles: number; newStories: number; updatedStories: number };

export async function runIngest(): Promise<IngestReport> {
  const sb = db();
  const { data: run } = await sb.from("ingest_runs").insert({}).select("id").single();

  // keep the sources table in sync with the registry
  await sb.from("sources").upsert(SOURCES.map((s) => ({ id: s.id, name: s.name, url: s.url, tier: s.tier, language: s.language })), { onConflict: "id" });
  const { data: enabledRows } = await sb.from("sources").select("id").eq("enabled", true);
  const enabled = new Set((enabledRows ?? []).map((r) => r.id));
  const sources = SOURCES.filter((s) => enabled.has(s.id));

  const results = await Promise.all(
    sources.map(async (src) => {
      const attemptAt = new Date().toISOString();
      try {
        const items = await fetchFeed(src.url);
        await sb.from("sources").update({ last_attempt_at: attemptAt, last_success_at: attemptAt, last_error: null, consecutive_failures: 0, last_item_count: items.length }).eq("id", src.id);
        return { src, items, error: null as string | null };
      } catch (e) {
        const error = e instanceof Error ? e.message : String(e);
        const { data: cur } = await sb.from("sources").select("consecutive_failures").eq("id", src.id).single();
        await sb.from("sources").update({ last_attempt_at: attemptAt, last_error: error.slice(0, 300), consecutive_failures: (cur?.consecutive_failures ?? 0) + 1 }).eq("id", src.id);
        return { src, items: [] as FeedItem[], error };
      }
    }),
  );

  // Only new URLs
  const cutoff = Date.now() - MAX_ITEM_AGE_H * 3600e3;
  const candidates = results.flatMap((r) => r.items.map((it) => ({ src: r.src, it })))
    .filter(({ it }) => !it.publishedAt || Date.parse(it.publishedAt) > cutoff);
  const urls = uniq(candidates.map((c) => c.it.link));
  const existing = new Set<string>();
  for (let i = 0; i < urls.length; i += 200) {
    const { data } = await sb.from("articles").select("url").in("url", urls.slice(i, i + 200));
    data?.forEach((d) => existing.add(d.url));
  }
  const fresh = candidates.filter((c) => !existing.has(c.it.link) && (existing.add(c.it.link), true));
  // Translate non-English headlines + summaries to English (originals kept).
  const foreign = fresh.filter((f) => f.src.language !== "en");
  const originals = new Map<FeedItem, { title: string; lang: string }>();
  for (let i = 0; i < foreign.length; i += 25) {
    const batch = foreign.slice(i, i + 25);
    const out = await toEnglish(batch.flatMap(({ it }) => [it.title, it.summary.slice(0, 300)]));
    batch.forEach(({ it, src }, j) => {
      const title = out[j * 2], summary = out[j * 2 + 1];
      if (title) { originals.set(it, { title: it.title, lang: src.language }); it.title = title; }
      if (summary) it.summary = summary;
    });
  }
  fresh.sort((a, b) => (a.it.publishedAt ?? "").localeCompare(b.it.publishedAt ?? ""));

  // Recent stories for clustering
  const { data: recent } = await sb.from("stories").select("*").gte("last_updated_at", new Date(Date.now() - 48 * 3600e3).toISOString()).eq("is_sample", false);
  const stories: StoryRow[] = (recent ?? []) as StoryRow[];
  const touched = new Map<string, StoryRow>();
  const outletsByStory = new Map<string, Set<string>>();
  let newStories = 0;

  for (const { src, it } of fresh) {
    const c = classify(it.title, it.summary, src);
    const entities = [...c.people, ...c.clubs];
    const idx = findMatch({ title: it.title, entities, publishedAt: it.publishedAt }, stories.map((s) => ({ title: s.headline, entities: [...s.people, ...s.clubs], publishedAt: s.last_updated_at })));
    let story: StoryRow;
    if (idx >= 0) {
      story = stories[idx];
      story.competitions = uniq([...story.competitions, ...c.competitions]);
      story.clubs = uniq([...story.clubs, ...c.clubs]);
      story.people = uniq([...story.people, ...c.people]);
      story.speakers = uniq([...(story.speakers ?? []), ...c.speakers]);
      story.labels = uniq([...story.labels, ...c.labels]);
      story.article_count += 1;
      story.last_updated_at = new Date().toISOString();
      story.image_url ??= it.imageUrl;
      // Upgrade confirmation if a tier-1 outlet confirms
      if (c.confirmation === "confirmed") story.confirmation = "confirmed";
      if (src.tier < story.best_tier) { story.best_tier = src.tier; story.headline = it.title; story.summary = it.summary; }
    } else {
      const { data: created, error } = await sb.from("stories").insert({
        headline: it.title, summary: it.summary, image_url: it.imageUrl,
        original_language: originals.get(it)?.lang ?? (src.language === "en" ? null : src.language), headline_original: originals.get(it)?.title ?? null, competitions: c.competitions, clubs: c.clubs,
        people: c.people, speakers: c.speakers, labels: c.labels, category: c.category, confirmation: c.confirmation, best_tier: src.tier,
        first_seen_at: it.publishedAt ?? new Date().toISOString(), last_updated_at: new Date().toISOString(),
      }).select("*").single();
      if (error || !created) continue;
      story = created as StoryRow;
      stories.push(story);
      newStories++;
    }
    await sb.from("articles").insert({ story_id: story.id, source_id: src.id, url: it.link, title: it.title, title_original: originals.get(it)?.title ?? null, summary: it.summary, image_url: it.imageUrl, published_at: it.publishedAt, language: src.language });
    touched.set(story.id, story);
    outletsByStory.set(story.id, (outletsByStory.get(story.id) ?? new Set()).add(src.name));
  }

  // Recompute outlet counts + scores for touched stories, and re-score everything recent (timeliness decays)
  for (const s of stories) {
    if (touched.has(s.id)) {
      const { data: arts } = await sb.from("articles").select("source_id").eq("story_id", s.id);
      const names = new Set((arts ?? []).map((a) => SOURCES.find((x) => x.id === a.source_id)?.name ?? a.source_id));
      s.outlet_count = names.size;
    }
    const r = scoreStory({
      firstSeenAt: s.first_seen_at, lastUpdatedAt: s.last_updated_at, outletCount: s.outlet_count, articleCount: s.article_count,
      bestTier: s.best_tier, priorityPeople: s.people.length, bigClubs: s.clubs.filter((c) => CLUBS.some((x) => x.name === c)).length,
      labels: s.labels, category: s.category, confirmation: s.confirmation, override: s.editorial_override,
    });
    await sb.from("stories").update({
      headline: s.headline, summary: s.summary, image_url: s.image_url, competitions: s.competitions, clubs: s.clubs, people: s.people, speakers: s.speakers ?? [],
      labels: s.labels, confirmation: s.confirmation, best_tier: s.best_tier, outlet_count: s.outlet_count, article_count: s.article_count,
      last_updated_at: s.last_updated_at, score: r.total, score_tier: r.tier, score_detail: r, trend: r.trend, urgency: r.urgency,
    }).eq("id", s.id);
  }

  // Translate anything still in its original language
  await backfillTranslations().catch(() => 0);

  // Headshots / crests for anyone new (best effort, never fails the run)
  await ensureEntityImages([...touched.values()].flatMap((s) => [...s.people, ...s.clubs])).catch(() => {});

  const report: IngestReport = {
    sourcesOk: results.filter((r) => !r.error).length,
    sourcesFailed: results.filter((r) => r.error).map((r) => ({ id: r.src.id, error: r.error! })),
    newArticles: fresh.length, newStories, updatedStories: touched.size - newStories,
  };
  if (run) await sb.from("ingest_runs").update({ finished_at: new Date().toISOString(), sources_ok: report.sourcesOk, sources_failed: report.sourcesFailed.length, new_articles: report.newArticles, new_stories: newStories }).eq("id", run.id);
  return report;
}

export type { Source };
