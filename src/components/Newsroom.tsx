"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { DashboardData } from "@/lib/queries";
import type { StoryRow } from "@/lib/types";
import { COMPETITIONS } from "@/lib/taxonomy";
import { ago, fmtPT } from "@/lib/time";
import { StoryCard } from "./StoryCard";
import { Ticker } from "./Ticker";
import { Scoreboard } from "./Scoreboard";
import { SectionTitle } from "./ui";
import { SOURCES } from "@/lib/sources";

const NON_EN = new Set(SOURCES.filter((s) => s.language !== "en").map((s) => s.id));

const TABS: { id: string; label: string; match: (s: StoryRow) => boolean }[] = [
  { id: "debates", label: "Opinions & Debates", match: (s) => s.category === "opinion_debate" || s.labels.includes("Debate worthy") },
  { id: "reactions", label: "Match & Player", match: (s) => s.category === "match_reaction" || s.labels.includes("Player performance") },
  { id: "breaking", label: "Breaking", match: (s) => s.labels.includes("Breaking news") },
  { id: "transfers", label: "Transfer Center", match: (s) => s.labels.includes("Transfer news") },
  { id: "historic", label: "Historic & Funny", match: (s) => s.category === "storytelling_history" || s.category === "culture_humor" },
  { id: "all", label: "Everything", match: () => true },
];

/** Pick a balanced lineup: best debate + best reaction + best other, else top scores. */
function lineup(stories: StoryRow[]): StoryRow[] {
  const pool = stories.filter((s) => s.status !== "dismissed").sort((a, b) => b.score - a.score);
  const picks: StoryRow[] = [];
  const take = (f: (s: StoryRow) => boolean) => { const s = pool.find((x) => f(x) && !picks.includes(x) && x.score >= 55); if (s) picks.push(s); };
  take((s) => s.editorial_override);
  take((s) => s.category === "opinion_debate");
  take((s) => s.category === "match_reaction");
  take((s) => s.category !== "opinion_debate" && s.category !== "match_reaction");
  for (const s of pool) if (picks.length < 3 && !picks.includes(s) && s.score >= 55) picks.push(s);
  return picks.slice(0, 3);
}

export function Newsroom({ data, overnightFrom }: { data: DashboardData; overnightFrom: string }) {
  const router = useRouter();
  const [stories, setStories] = useState(data.stories);
  const [tab, setTab] = useState("debates");
  const [league, setLeague] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState<string | null>(null);
  const [fetching, setFetching] = useState<string | null>(null);
  async function fetchNow() {
    setFetching("Fetching news… (up to a minute)");
    const r = await fetch("/api/ingest-now", { method: "POST" }).then((x) => x.json()).catch(() => ({ ok: false, error: "network error" }));
    setFetching(r.ok ? `Done: ${r.newArticles} new articles, ${r.newStories} new stories, ${r.sourcesOk} sources OK${r.sourcesFailed?.length ? `, ${r.sourcesFailed.length} failing` : ""}.` : `Failed: ${r.error}`);
    router.refresh();
  }
  const [showOriginal, setShowOriginal] = useState(false);
  useEffect(() => setStories(data.stories), [data.stories]);
  // English only: hide stories whose sources are all non-English and that aren't translated yet.
  const untranslated = (s: StoryRow) => !s.headline_original && (s.original_language ? s.original_language !== "en" : (s.articles ?? []).length > 0 && (s.articles ?? []).every((a) => NON_EN.has(a.source_id)));
  useEffect(() => { const t = setInterval(() => router.refresh(), 120_000); return () => clearInterval(t); }, [router]);

  const waiting = stories.filter(untranslated).length;
  const visible = stories.filter((s) => s.status !== "dismissed" && s.status !== "archived" && (showOriginal || !untranslated(s)));
  const picks = useMemo(() => lineup(visible), [visible]);
  const overnight = visible.filter((s) => s.first_seen_at >= overnightFrom).sort((a, b) => b.score - a.score);
  const trending = visible.filter((s) => s.trend === "rising").sort((a, b) => b.score - a.score).slice(0, 8);
  const urgent = visible.filter((s) => s.urgency === "Record now" || (s.labels.includes("Breaking news") && Date.now() - Date.parse(s.first_seen_at) < 3 * 3600e3));
  const byTime = [...visible].sort((a, b) => b.last_updated_at.localeCompare(a.last_updated_at));
  const tabDef = TABS.find((t) => t.id === tab)!;
  const ql = q.trim().toLowerCase();
  const feed = visible.filter((s) => tabDef.match(s) && (!league || s.competitions.includes(league)) && (!ql || `${s.headline} ${s.people.join(" ")} ${s.clubs.join(" ")}`.toLowerCase().includes(ql)));
  const people = Object.entries(visible.reduce<Record<string, number>>((acc, s) => { s.people.forEach((p) => (acc[p] = (acc[p] ?? 0) + 1)); return acc; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const okSources = data.sources.filter((s) => s.last_success_at && !s.last_error).length;
  const lastSuccess = data.sources.map((s) => s.last_success_at).filter(Boolean).sort().at(-1) ?? null;
  const stale = !lastSuccess || Date.now() - Date.parse(lastSuccess) > 45 * 60e3;

  async function onStatus(id: string, patch: Record<string, unknown>) {
    setStories((all) => all.map((s) => (s.id === id ? { ...s, ...patch } as StoryRow : s)));
    const res = await fetch(`/api/stories/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
    if (!res.ok) { alert("Could not save that change."); router.refresh(); }
  }
  function openStory(id: string) {
    setFocus(id); setTab("all"); setLeague(null); setQ("");
    setTimeout(() => document.getElementById(`story-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  }

  return (
    <div className="min-h-screen">
      {data.mode === "sample" && (
        <div className="bg-warn px-4 py-1.5 text-center text-xs text-ink">
          <b className="uppercase tracking-wider">Sample data — database not connected. Nothing below is real news.</b>
          {data.diagnostics && <span className="block">
            Found settings: {data.diagnostics.found.join(", ") || "none"}
            {data.diagnostics.missingUrl && " · missing: Supabase URL"}{data.diagnostics.missingKey && " · missing: Supabase secret key"}
            {data.diagnostics.otherNames.length > 0 && ` · other: ${data.diagnostics.otherNames.join(", ")}`}
            {!data.diagnostics.found.length && " — connect Supabase in Vercel → Storage, then Redeploy."}
          </span>}
        </div>
      )}
      {data.mode === "error" && <div className="bg-live px-4 py-1.5 text-center text-xs font-bold text-white">Live data unavailable: {data.error}</div>}
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
        <div className="font-display text-2xl font-extrabold tracking-tight">MATCHDAY <span className="text-accent">A3</span> <span className="ml-1 text-base font-semibold text-muted">NEWSROOM</span></div>
        <div className="flex items-center gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${stale ? "bg-live" : "bg-ok pulse-dot"}`} />{stale ? "Stale" : "Live"} · refreshed {ago(lastSuccess)}</span>
          <span>{okSources}/{data.sources.length} sources OK</span>
          {data.mode === "live" && <button onClick={fetchNow} disabled={!!fetching && fetching.startsWith("Fetching")} className="rounded-md px-2.5 py-1 font-semibold text-text ring-1 ring-line hover:ring-accent disabled:opacity-50">↻ Fetch news now</button>}
        </div>
      </header>
      {waiting > 0 && data.mode === "live" && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line bg-panel px-4 py-1.5 text-xs md:px-6">
          <span>{waiting} non-English {waiting === 1 ? "story is" : "stories are"} hidden until translated.</span>
          {!data.translationOn && <span className="text-warn">Translation is off: add DEEPL_API_KEY in Vercel, then Redeploy.</span>}
          {data.translationOn && <span className="text-muted">Translating automatically — press “Fetch news now” to speed it up.</span>}
          <button onClick={() => setShowOriginal(!showOriginal)} className="ml-auto underline">{showOriginal ? "Hide them" : "Show originals anyway"}</button>
        </div>
      )}
      {fetching && <div className="border-t border-line bg-panel px-4 py-1.5 text-xs md:px-6">{fetching}</div>}
      {data.mode === "live" && data.scheduler && !data.scheduler.ok && <div className="bg-live/15 px-4 py-1.5 text-xs text-live md:px-6">Automatic updates not scheduled: {data.scheduler.error}</div>}
      {data.mode === "live" && data.scheduler?.ok && !data.lastRun && <div className="bg-panel px-4 py-1.5 text-xs text-muted md:px-6">Automatic updates are scheduled every {data.scheduler.every}. First pull pending — or press “Fetch news now”.</div>}
      <Ticker stories={byTime.filter((s) => s.score >= 50).concat(byTime.filter((s) => s.score < 50)).slice(0, 20)} onOpen={openStory} />
      <Scoreboard sample={data.mode !== "live"} />

      {/* Five-second status: answers the 5 questions at a glance */}
      <div className="grid grid-cols-2 gap-px bg-line md:grid-cols-4">
        {[
          ["Urgent now", urgent.length, urgent.length ? "text-live" : "text-muted"],
          ["Overnight stories", overnight.length, "text-text"],
          ["Trending (rising)", trending.length, "text-accent"],
          ["Today's picks", picks.length, "text-text"],
        ].map(([l, n, c]) => (
          <div key={l as string} className="bg-ink px-4 py-3"><div className={`font-display text-3xl font-extrabold tabular-nums ${c}`}>{n}</div><div className="text-xs uppercase tracking-wider text-muted">{l}</div></div>
        ))}
      </div>

      <main className="grid gap-6 p-4 md:p-6 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-8">
          <section>
            <SectionTitle n="01" hint="Balanced lineup: debate + reaction + one more">Record today</SectionTitle>
            {picks.length ? <div className="grid gap-3 xl:grid-cols-3">{picks.map((s) => <StoryCard key={s.id} story={s} images={data.images} onStatus={onStatus} />)}</div>
              : <p className="text-sm text-muted">No story has scored 55+ yet. Check the feeds below.</p>}
          </section>

          <section>
            <SectionTitle n="02" hint={`Since ${fmtPT(overnightFrom, { weekday: "short", hour: "numeric" })}`}>Overnight</SectionTitle>
            {overnight.length ? <div className="space-y-2">{overnight.slice(0, 6).map((s) => <StoryCard key={s.id} story={s} images={data.images} onStatus={onStatus} compact />)}</div>
              : <p className="text-sm text-muted">Nothing new since 10pm PT.</p>}
            {overnight.length > 6 && <p className="mt-2 text-xs text-muted">+{overnight.length - 6} more in the feed below.</p>}
          </section>

          <section>
            <SectionTitle n="03">Newsdesk</SectionTitle>
            <div className="mb-3 flex gap-1 overflow-x-auto pb-1">
              {TABS.map((t) => (
                <button key={t.id} onClick={() => setTab(t.id)} className={`shrink-0 rounded-md px-3 py-1.5 text-sm font-semibold ${tab === t.id ? "bg-accent text-ink" : "text-muted ring-1 ring-line hover:text-text"}`}>
                  {t.label} <span className="opacity-60">{visible.filter(t.match).length}</span>
                </button>
              ))}
            </div>
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search player, club, headline…" className="w-full rounded-md border border-line bg-panel px-3 py-1.5 text-sm outline-none focus:border-accent sm:w-64" />
              <button onClick={() => setLeague(null)} className={`rounded px-2 py-1 text-xs font-bold ${!league ? "text-accent" : "text-muted"}`}>ALL</button>
              {COMPETITIONS.filter((c) => visible.some((s) => s.competitions.includes(c.id))).map((c) => (
                <button key={c.id} onClick={() => setLeague(league === c.id ? null : c.id)} className={`rounded px-2 py-1 font-display text-xs font-bold tracking-wider ring-1 ${league === c.id ? "bg-accent text-ink ring-accent" : "text-muted ring-line hover:text-text"}`}>{c.short}</button>
              ))}
            </div>
            <div className="space-y-2">
              {feed.length ? feed.slice(0, 60).map((s) => <StoryCard key={s.id} story={s} images={data.images} onStatus={onStatus} compact defaultOpen={focus === s.id} />) : <p className="text-sm text-muted">No stories match.</p>}
            </div>
          </section>
        </div>

        <aside className="space-y-8">
          <section>
            <SectionTitle hint="Gaining coverage now">Trending worldwide</SectionTitle>
            <ol className="space-y-1">
              {trending.map((s, n) => (
                <li key={s.id}><button onClick={() => openStory(s.id)} className="flex w-full gap-3 rounded-md p-2 text-left text-sm hover:bg-panel">
                  <span className="font-display text-lg font-extrabold text-muted tabular-nums">{n + 1}</span>
                  <span className="flex-1 leading-snug">{s.headline}<span className="mt-0.5 block text-xs text-muted">{s.outlet_count} outlets · {ago(s.last_updated_at)}</span></span>
                  <span className="font-display font-bold text-accent">{s.score}</span>
                </button></li>
              ))}
              {!trending.length && <li className="text-sm text-muted">Nothing rising right now.</li>}
            </ol>
          </section>
          <section>
            <SectionTitle hint="Watchlist mentions, 72h">Player watch</SectionTitle>
            <div className="flex flex-wrap gap-1.5">
              {people.map(([p, n]) => <button key={p} onClick={() => { setQ(p); setTab("all"); }} className="rounded-full bg-panel px-2.5 py-1 text-xs ring-1 ring-line hover:ring-accent">{p} <b className="text-accent">{n}</b></button>)}
              {!people.length && <p className="text-sm text-muted">No watchlist mentions yet.</p>}
            </div>
          </section>
          <section>
            <details className="rounded-lg border border-line bg-panel p-3">
              <summary className="cursor-pointer text-sm font-semibold">Source health ({okSources}/{data.sources.length})</summary>
              <ul className="mt-2 space-y-1 text-xs">
                {data.sources.map((s) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${s.last_error ? "bg-live" : s.last_success_at ? "bg-ok" : "bg-muted"}`} />
                    <span className="flex-1 truncate">{s.name} <span className="text-muted">({s.id})</span></span>
                    <span className="text-muted" title={s.last_error ?? ""}>{s.last_error ? "failing" : `ok ${ago(s.last_success_at)}`}</span>
                  </li>
                ))}
              </ul>
              {data.lastRun && <p className="mt-2 text-xs text-muted">Last run {fmtPT(data.lastRun.started_at)} · {data.lastRun.new_stories ?? 0} new stories</p>}
            </details>
          </section>
          <section className="rounded-lg border border-dashed border-line p-3 text-xs text-muted">
            Coming next: Morning briefing email (Phase 3), Upcoming matches in PT (needs football-data.org key), Content Production Center (Phase 4), Analytics (Phase 5).
          </section>
        </aside>
      </main>
    </div>
  );
}
