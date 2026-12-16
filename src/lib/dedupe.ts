// Groups reports of the same event into one developing story using token overlap
// on headlines, boosted by shared named entities. Cheap, deterministic, no AI cost.

const STOP = new Set("the a an and or of to in on at for with from by as is are was were be has have had it its this that after before over into his her their says said say v vs new how why what who will can could".split(" "));

export function tokens(s: string): Set<string> {
  return new Set(
    s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)),
  );
}

export function similarity(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const w of a) if (b.has(w)) inter++;
  return inter / Math.min(a.size, b.size);
}

export type Clusterable = { title: string; entities: string[]; publishedAt: string | null };

/** Returns the index of the best matching existing story, or -1. */
export function findMatch(item: Clusterable, stories: Clusterable[], windowHours = 48): number {
  const it = tokens(item.title);
  const t = item.publishedAt ? Date.parse(item.publishedAt) : Date.now();
  let best = -1, bestScore = 0;
  stories.forEach((s, i) => {
    const st = s.publishedAt ? Date.parse(s.publishedAt) : Date.now();
    if (Math.abs(t - st) > windowHours * 3600e3) return;
    const shared = item.entities.filter((e) => s.entities.includes(e)).length;
    const score = similarity(it, tokens(s.title)) + (shared ? 0.15 * Math.min(shared, 2) : 0);
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return bestScore >= 0.55 ? best : -1;
}
