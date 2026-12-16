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
