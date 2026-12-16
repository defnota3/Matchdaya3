import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
vi.mock("server-only", () => ({}));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({}) }));
import { parseFeed } from "../src/lib/rss";
import { classify } from "../src/lib/classify";
import { findMatch } from "../src/lib/dedupe";
import { scoreStory } from "../src/lib/score";
import { overnightStart } from "../src/lib/time";

const fx = (f: string) => readFileSync(new URL(`./fixtures/${f}`, import.meta.url), "utf8");

describe("parseFeed", () => {
  it("parses RSS with CDATA, HTML and media thumbnails", () => {
    const items = parseFeed(fx("rss.xml"));
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ title: "Arsenal complete signing of midfielder", link: "https://example.com/a", summary: "The club confirmed the deal on Tuesday.", imageUrl: "https://example.com/a.jpg", publishedAt: "2026-12-15T21:10:00.000Z" });
    expect(items[1].summary).toBe("Report & reaction");
  });
  it("parses Atom", () => {
    const [e] = parseFeed(fx("atom.xml"));
    expect(e).toMatchObject({ title: "Bayern linked with Wirtz return", link: "https://example.com/c", publishedAt: "2026-12-15T20:00:00.000Z" });
  });
  it("rejects non-feeds", () => expect(() => parseFeed("<html><body>hi</body></html>")).toThrow());
});

describe("classify", () => {
  it("labels a tier-1 completed transfer as confirmed transfer news", () => {
    const c = classify("Arsenal complete signing of midfielder", "The club confirmed the deal", { tier: 1 });
    expect(c.confirmation).toBe("confirmed");
    expect(c.labels).toContain("Transfer news");
    expect(c.clubs).toContain("Arsenal");
    expect(c.competitions).toContain("premier-league");
  });
  it("never marks a tier-2 claim as confirmed", () => {
    expect(classify("Barcelona confirm new signing", "", { tier: 2 }).confirmation).toBe("credible_report");
  });
  it("labels links as rumours and finds watchlist players by surname", () => {
    const c = classify("Bayern linked with Wirtz return", "", { tier: 3 });
    expect(c.confirmation).toBe("rumour");
    expect(c.people).toContain("Florian Wirtz");
  });
  it("detects match reactions", () => {
    const c = classify("Haaland hat-trick as Man City beat rivals", "", { tier: 1 });
    expect(c.category).toBe("match_reaction");
    expect(c.clubs).toContain("Manchester City");
  });
});

describe("dedupe", () => {
  const now = new Date().toISOString();
  it("groups the same event reported differently", () => {
    const stories = [{ title: "Chelsea sack head coach after poor run", entities: ["Chelsea"], publishedAt: now }];
    expect(findMatch({ title: "Chelsea head coach sacked following poor run of results", entities: ["Chelsea"], publishedAt: now }, stories)).toBe(0);
  });
  it("keeps different stories apart", () => {
    const stories = [{ title: "Chelsea sack head coach after poor run", entities: ["Chelsea"], publishedAt: now }];
    expect(findMatch({ title: "Salah breaks Liverpool scoring record", entities: ["Liverpool"], publishedAt: now }, stories)).toBe(-1);
  });
});

describe("scoreStory", () => {
  const base = { articleCount: 1, bestTier: 1 as const, priorityPeople: 0, bigClubs: 0, labels: [], category: "match_reaction" as const, confirmation: "credible_report" as const };
  it("rewards fresh, widely covered, debate-worthy star stories", () => {
    const now = Date.now(), t = new Date(now - 3600e3).toISOString();
    const hi = scoreStory({ ...base, firstSeenAt: t, lastUpdatedAt: t, outletCount: 5, articleCount: 6, priorityPeople: 2, bigClubs: 2, labels: ["Debate worthy", "Controversial", "Breaking news"], now });
    const lo = scoreStory({ ...base, firstSeenAt: new Date(now - 60 * 3600e3).toISOString(), lastUpdatedAt: new Date(now - 50 * 3600e3).toISOString(), outletCount: 1, now });
    expect(hi.total).toBeGreaterThanOrEqual(85);
    expect(hi.tier).toBe("priority");
    expect(lo.tier).toBe("low");
    expect(lo.trend).toBe("fading");
  });
  it("editorial override forces priority", () => {
    const t = new Date(Date.now() - 80 * 3600e3).toISOString();
    expect(scoreStory({ ...base, firstSeenAt: t, lastUpdatedAt: t, outletCount: 1, override: true }).total).toBeGreaterThanOrEqual(90);
  });
});

describe("overnightStart", () => {
  it("is 10pm PT the previous evening at 7am PT", () => {
    // 2026-12-16 07:00 PST = 15:00 UTC → window starts 2026-12-16 06:00 UTC (22:00 PST Dec 15)
    expect(overnightStart(new Date("2026-12-16T15:00:00Z")).toISOString()).toBe("2026-12-16T06:00:00.000Z");
  });
});

import { toRow } from "../src/lib/scores";
describe("scores", () => {
  it("maps a football-data.org v4 match", () => {
    const r = toRow({ id: 1, utcDate: "2026-12-16T20:00:00Z", status: "IN_PLAY", minute: 63, competition: { code: "PL", name: "Premier League" },
      homeTeam: { name: "Arsenal FC", shortName: "Arsenal", crest: "x.png" }, awayTeam: { name: "Chelsea FC" }, score: { fullTime: { home: 2, away: 1 } } });
    expect(r).toMatchObject({ home: "Arsenal", away: "Chelsea FC", home_score: 2, away_score: 1, minute: 63, competition_code: "PL" });
  });
});

import { findSpeakers } from "../src/lib/classify";
import { parseWikiSearch } from "../src/lib/images";
describe("photos & speakers", () => {
  it("finds who is speaking in a headline", () => {
    expect(findSpeakers("Haaland says City can still win the league", ["Erling Haaland"])).toEqual(["Erling Haaland"]);
    expect(findSpeakers("Bellingham: 'We were not good enough'", ["Jude Bellingham"])).toEqual(["Jude Bellingham"]);
    expect(findSpeakers("'I'm staying' – Salah", ["Mohamed Salah"])).toEqual(["Mohamed Salah"]);
    expect(findSpeakers("Arteta praises Saka after win", ["Bukayo Saka"])).toEqual([]);
  });
  it("reads a Wikipedia search result", () => {
    expect(parseWikiSearch({ query: { pages: { "1": { index: 1, title: "Bukayo Saka", thumbnail: { source: "https://upload.wikimedia.org/x.jpg" } } } } }))
      .toEqual({ image_url: "https://upload.wikimedia.org/x.jpg", page_url: "https://en.wikipedia.org/wiki/Bukayo_Saka" });
    expect(parseWikiSearch({})).toEqual({ image_url: null, page_url: null });
  });
});
