import "server-only";
import { db } from "./db";

// Live scores & fixtures from football-data.org (official API, free tier with key).
// Free tier: 10 requests/minute, top competitions only. One request returns all of them.

export const SCORES_COMPETITIONS: Record<string, string> = {
  PL: "EPL", PD: "LIGA", SA: "SA", BL1: "BUN", FL1: "L1", CL: "UCL", WC: "WC", EC: "EURO",
  ELC: "CHAMP", DED: "ERE", PPL: "POR", BSA: "BRA",
};

export type MatchRow = {
  id: number; competition_code: string; competition_name: string; utc_date: string; status: string; minute: number | null;
  home: string; away: string; home_crest: string | null; away_crest: string | null; home_score: number | null; away_score: number | null; updated_at: string;
};

type ApiMatch = {
  id: number; utcDate: string; status: string; minute?: number | null;
  competition: { code: string; name: string };
  homeTeam: { shortName?: string; name: string; crest?: string }; awayTeam: { shortName?: string; name: string; crest?: string };
  score: { fullTime: { home: number | null; away: number | null } };
};

export function toRow(m: ApiMatch): MatchRow {
  return {
    id: m.id, competition_code: m.competition.code, competition_name: m.competition.name, utc_date: m.utcDate, status: m.status,
    minute: m.minute ?? null, home: m.homeTeam.shortName || m.homeTeam.name, away: m.awayTeam.shortName || m.awayTeam.name,
    home_crest: m.homeTeam.crest ?? null, away_crest: m.awayTeam.crest ?? null,
    home_score: m.score.fullTime.home, away_score: m.score.fullTime.away, updated_at: new Date().toISOString(),
  };
}

export const scoresConfigured = () => Boolean(process.env.FOOTBALL_DATA_API_KEY);

/** Fetch yesterday → +2 days and store. Returns number of matches, or throws. */
export async function refreshScores(): Promise<number> {
  if (!scoresConfigured()) throw new Error("FOOTBALL_DATA_API_KEY not set");
  const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const res = await fetch(`https://api.football-data.org/v4/matches?dateFrom=${day(-1)}&dateTo=${day(2)}`, {
    headers: { "X-Auth-Token": process.env.FOOTBALL_DATA_API_KEY! }, cache: "no-store", signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`football-data.org HTTP ${res.status}`);
  const rows = ((await res.json()).matches as ApiMatch[]).map(toRow);
  if (rows.length) {
    const { error } = await db().from("matches").upsert(rows, { onConflict: "id" });
    if (error) throw new Error(error.message);
  }
  await db().from("settings").upsert({ key: "scores", value: { ok: true, at: new Date().toISOString(), count: rows.length } });
  return rows.length;
}

let lastLive = 0;
/** Matches for the dashboard. Refreshes from the API at most once a minute while someone is watching. */
export async function getMatches(): Promise<{ matches: MatchRow[]; status: "live" | "not_configured" | "error"; error?: string; updatedAt: string | null }> {
  if (!scoresConfigured()) return { matches: [], status: "not_configured", updatedAt: null };
  let error: string | undefined;
  if (Date.now() - lastLive > 60_000) {
    lastLive = Date.now();
    await refreshScores().catch((e) => (error = e instanceof Error ? e.message : String(e)));
  }
  const { data } = await db().from("matches").select("*")
    .gte("utc_date", new Date(Date.now() - 30 * 3600e3).toISOString()).lte("utc_date", new Date(Date.now() + 48 * 3600e3).toISOString()).order("utc_date");
  const { data: st } = await db().from("settings").select("value").eq("key", "scores").maybeSingle();
  return { matches: (data ?? []) as MatchRow[], status: error ? "error" : "live", error, updatedAt: st?.value?.at ?? null };
}
