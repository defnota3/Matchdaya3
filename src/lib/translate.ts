import "server-only";
import { db } from "./db";

// Translation via DeepL API Free ($0, 500,000 characters/month).
// We stop at MONTHLY_CAP so the free limit is never exceeded.
const MONTHLY_CAP = 450_000;

export const translateConfigured = () => Boolean(process.env.DEEPL_API_KEY);

function endpoint(key: string) {
  // Free-plan keys end in ":fx" and use the api-free host.
  return key.endsWith(":fx") ? "https://api-free.deepl.com/v2/translate" : "https://api.deepl.com/v2/translate";
}

async function usage(month: string): Promise<number> {
  const { data } = await db().from("settings").select("value").eq("key", "deepl_usage").maybeSingle();
  return data?.value?.month === month ? Number(data.value.chars) : 0;
}

/** Translates texts to English. Returns null for any text it couldn't translate (cap reached / error). */
export async function toEnglish(texts: string[]): Promise<(string | null)[]> {
  const key = process.env.DEEPL_API_KEY;
  if (!key || !texts.length) return texts.map(() => null);
  const month = new Date().toISOString().slice(0, 7);
  const used = await usage(month);
  const chars = texts.reduce((n, t) => n + t.length, 0);
  if (used + chars > MONTHLY_CAP) return texts.map(() => null);
  try {
    const res = await fetch(endpoint(key), {
      method: "POST",
      headers: { Authorization: `DeepL-Auth-Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ text: texts, target_lang: "EN-US" }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`DeepL HTTP ${res.status}`);
    const out = (await res.json()).translations as { text: string }[];
    await db().from("settings").upsert({ key: "deepl_usage", value: { month, chars: used + chars } });
    return texts.map((_, i) => out[i]?.text ?? null);
  } catch {
    return texts.map(() => null);
  }
}

/**
 * Translate stories saved before translation was available (or while the key
 * was missing). Language comes from the story's sources. Runs every ingest.
 */
export async function backfillTranslations(limit = 60): Promise<number> {
  if (!translateConfigured()) return 0;
  const { SOURCES } = await import("./sources");
  const langOf = (id: string) => SOURCES.find((s) => s.id === id)?.language ?? "en";
  const since = new Date(Date.now() - 72 * 3600e3).toISOString();
  const { data } = await db().from("stories").select("id, headline, summary, original_language, articles(id, source_id, title, title_original)")
    .is("headline_original", null).gte("last_updated_at", since).limit(300);
  const todo = (data ?? []).map((s) => {
    const arts = (s.articles ?? []) as { id: string; source_id: string; title: string; title_original: string | null }[];
    const lang = s.original_language ?? (arts.length && arts.every((a) => langOf(a.source_id) !== "en") ? langOf(arts[0].source_id) : null);
    return { s, arts, lang };
  }).filter((x) => x.lang && x.lang !== "en").slice(0, limit);
  let done = 0;
  for (let i = 0; i < todo.length; i += 20) {
    const batch = todo.slice(i, i + 20);
    const out = await toEnglish(batch.flatMap(({ s }) => [s.headline, (s.summary ?? "").slice(0, 300) || " "]));
    for (const [j, { s, arts, lang }] of batch.entries()) {
      const title = out[j * 2];
      if (!title) continue;
      await db().from("stories").update({ headline: title, summary: out[j * 2 + 1]?.trim() || s.summary, original_language: lang, headline_original: s.headline }).eq("id", s.id);
      done++;
      // article titles too
      const foreign = arts.filter((a) => !a.title_original && langOf(a.source_id) !== "en");
      if (foreign.length) {
        const t = await toEnglish(foreign.map((a) => a.title));
        await Promise.all(foreign.map((a, k) => t[k] && db().from("articles").update({ title: t[k], title_original: a.title }).eq("id", a.id)));
      }
    }
  }
  return done;
}
