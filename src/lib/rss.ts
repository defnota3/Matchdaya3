import { XMLParser } from "fast-xml-parser";

export type FeedItem = {
  title: string;
  link: string;
  summary: string;
  publishedAt: string | null; // ISO, UTC
  imageUrl: string | null;
  guid: string;
};

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", textNodeName: "#text", cdataPropName: "#cdata" });

function text(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (Array.isArray(v)) return text(v[0]);
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    return text(o["#cdata"] ?? o["#text"] ?? o["@_href"] ?? "");
  }
  return "";
}

export function stripHtml(s: string): string {
  return s
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function toIso(s: string): string | null {
  if (!s) return null;
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

function image(item: Record<string, unknown>): string | null {
  const cands = [item["media:thumbnail"], item["media:content"], item["enclosure"]].flat();
  for (const c of cands) {
    if (c && typeof c === "object") {
      const url = (c as Record<string, string>)["@_url"];
      const type = (c as Record<string, string>)["@_type"];
      if (url && (!type || type.startsWith("image"))) return url;
    }
  }
  return null;
}

/** Parses RSS 2.0 or Atom XML into normalised items. Throws on non-feed input. */
export function parseFeed(xml: string): FeedItem[] {
  const doc = parser.parse(xml);
  const rssItems = doc?.rss?.channel?.item;
  const atomEntries = doc?.feed?.entry;
  const raw = [rssItems ?? atomEntries ?? []].flat() as Record<string, unknown>[];
  if (!doc?.rss && !doc?.feed) throw new Error("Not an RSS or Atom feed");
  return raw
    .map((it) => {
      const linkField = it.link;
      let link = text(linkField);
      if (Array.isArray(linkField)) {
        const alt = (linkField as Record<string, string>[]).find((l) => !l["@_rel"] || l["@_rel"] === "alternate");
        link = alt?.["@_href"] ?? link;
      }
      const title = stripHtml(text(it.title));
      return {
        title,
        link: link.trim(),
        summary: stripHtml(text(it.description ?? it.summary ?? it.content)).slice(0, 600),
        publishedAt: toIso(text(it.pubDate ?? it.published ?? it.updated ?? it["dc:date"])),
        imageUrl: image(it),
        guid: text(it.guid ?? it.id) || link,
      };
    })
    .filter((i) => i.title && i.link);
}

/** Fetch with timeout and retries (exponential backoff). */
export async function fetchFeed(url: string, { retries = 2, timeoutMs = 10000 } = {}): Promise<FeedItem[]> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(timeoutMs),
        headers: { "User-Agent": "MatchdayA3-Newsroom/0.1 (RSS reader)", Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return parseFeed(await res.text());
    } catch (e) {
      lastErr = e;
      if (attempt < retries) await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}
