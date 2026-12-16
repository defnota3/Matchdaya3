import "server-only";
import { db, dbConfigured, dbDiagnostics } from "./db";
import { SAMPLE_STORIES } from "./sample";
import { SOURCES } from "./sources";
import { ensureSetup } from "./setup";
import { getEntityImages, type EntityImage } from "./images";
import type { SourceRow, StoryRow } from "./types";

export type DashboardData = {
  mode: "live" | "sample" | "error";
  error?: string;
  diagnostics?: ReturnType<typeof dbDiagnostics>;
  stories: StoryRow[];
  images: Record<string, EntityImage>;
  translationOn?: boolean;
  sources: SourceRow[];
  scheduler?: { ok: boolean; error?: string; every?: string } | null;
  lastRun: { started_at: string; finished_at: string | null; new_stories: number | null; sources_failed: number | null } | null;
};

export async function getDashboardData(): Promise<DashboardData> {
  if (!dbConfigured()) {
    return {
      mode: "sample", stories: SAMPLE_STORIES, images: {}, lastRun: null, diagnostics: dbDiagnostics(),
      sources: SOURCES.map((s) => ({ ...s, enabled: true, last_attempt_at: null, last_success_at: null, last_error: "Database not configured", consecutive_failures: 0, last_item_count: null })),
    };
  }
  try {
    await ensureSetup();
    const sb = db();
    const since = new Date(Date.now() - 72 * 3600e3).toISOString();
    const [stories, sources, run, sched] = await Promise.all([
      sb.from("stories").select("*, articles(id, story_id, source_id, url, title, title_original, published_at, fetched_at, sources(name, tier))")
        .in("status", ["active", "saved", "in_production"]).gte("last_updated_at", since).order("score", { ascending: false }).limit(300),
      sb.from("sources").select("*").order("tier"),
      sb.from("ingest_runs").select("started_at, finished_at, new_stories, sources_failed").order("id", { ascending: false }).limit(1).maybeSingle(),
      sb.from("settings").select("value").eq("key", "scheduler").maybeSingle(),
    ]);
    if (stories.error) throw stories.error;
    const list = (stories.data ?? []) as StoryRow[];
    const images = await getEntityImages(list.flatMap((s) => [...s.people, ...s.clubs])).catch(() => ({}));
    return { mode: "live", images, stories: list, sources: (sources.data ?? []) as SourceRow[], translationOn: Boolean(process.env.DEEPL_API_KEY), lastRun: run.data, scheduler: sched.data?.value ?? null };
  } catch (e) {
    return { mode: "error", images: {}, error: e instanceof Error ? e.message : String(e), stories: [], sources: [], lastRun: null };
  }
}
