import "server-only";
import { db } from "./db";
import { CLUBS } from "./taxonomy";

// Headshots and crests from Wikipedia's official API (free; images are
// Wikimedia-licensed and we always link back to the source page).
const UA = { "User-Agent": "MatchdayA3-Newsroom/0.1 (editorial dashboard)" };

export type EntityImage = { name: string; image_url: string | null; page_url: string | null };

export function wikiQuery(name: string) {
  const isClub = CLUBS.some((c) => c.name === name);
  return `${name} ${isClub ? "football club" : "footballer"}`;
}

export function parseWikiSearch(json: unknown): { image_url: string | null; page_url: string | null } {
  const pages = (json as { query?: { pages?: Record<string, { index?: number; title: string; thumbnail?: { source: string } }> } })?.query?.pages;
  if (!pages) return { image_url: null, page_url: null };
  const best = Object.values(pages).sort((a, b) => (a.index ?? 99) - (b.index ?? 99))[0];
  return { image_url: best.thumbnail?.source ?? null, page_url: `https://en.wikipedia.org/wiki/${encodeURIComponent(best.title.replace(/ /g, "_"))}` };
}

async function lookup(name: string): Promise<EntityImage> {
  const u = new URL("https://en.wikipedia.org/w/api.php");
  Object.entries({ action: "query", generator: "search", gsrsearch: wikiQuery(name), gsrlimit: "1", prop: "pageimages", piprop: "thumbnail", pithumbsize: "160", format: "json", origin: "*" })
    .forEach(([k, v]) => u.searchParams.set(k, v));
  const res = await fetch(u, { headers: UA, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Wikipedia HTTP ${res.status}`);
  return { name, ...parseWikiSearch(await res.json()) };
}

/** Make sure we have (or have tried) an image for each name. Caps lookups per run. */
export async function ensureEntityImages(names: string[], max = 25) {
  const uniq = [...new Set(names)];
  if (!uniq.length) return;
  const { data } = await db().from("entity_images").select("name, fetched_at").in("name", uniq);
  const have = new Map((data ?? []).map((r) => [r.name, r.fetched_at as string]));
  const stale = (n: string) => !have.has(n) || Date.now() - Date.parse(have.get(n)!) > 30 * 864e5; // refresh monthly
  const todo = uniq.filter(stale).slice(0, max);
  const rows = (await Promise.allSettled(todo.map(lookup))).flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  if (rows.length) await db().from("entity_images").upsert(rows.map((r) => ({ ...r, fetched_at: new Date().toISOString() })));
}

export async function getEntityImages(names: string[]): Promise<Record<string, EntityImage>> {
  const uniq = [...new Set(names)];
  if (!uniq.length) return {};
  const { data } = await db().from("entity_images").select("name, image_url, page_url").in("name", uniq);
  return Object.fromEntries((data ?? []).map((r) => [r.name, r as EntityImage]));
}
