"use client";
import { useState } from "react";
import type { StoryRow } from "@/lib/types";
import { CATEGORY_LABELS } from "@/lib/classify";
import { WEIGHTS } from "@/lib/score";
import { ago, fmtPT } from "@/lib/time";
import { CompBadge, ConfBadge, ScorePill, Trend } from "./ui";
import type { EntityImage } from "@/lib/images";

/* eslint-disable @next/next/no-img-element -- remote publisher / Wikimedia images */
function Avatar({ name, img, size = 28 }: { name: string; img?: EntityImage; size?: number }) {
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  return img?.image_url
    ? <img src={img.image_url} alt={name} title={name} width={size} height={size} className="shrink-0 rounded-full bg-panel-2 object-cover object-top ring-2 ring-panel" style={{ width: size, height: size }} loading="lazy" />
    : <span title={name} className="grid shrink-0 place-items-center rounded-full bg-panel-2 text-[10px] font-bold text-muted ring-2 ring-panel" style={{ width: size, height: size }}>{initials}</span>;
}

const PART_LABELS: Record<keyof typeof WEIGHTS, string> = { viral: "Viral potential (est.)", debate: "Debate potential", timeliness: "Timeliness", significance: "Significance", audience: "Audience relevance" };

export function StoryCard({ story, images = {}, onStatus, defaultOpen = false, compact = false }: { story: StoryRow; images?: Record<string, EntityImage>; onStatus?: (id: string, patch: Record<string, unknown>) => void; defaultOpen?: boolean; compact?: boolean }) {
  const speakers = story.speakers ?? [];
  const faces = [...speakers, ...story.people.filter((p) => !speakers.includes(p))];
  const [open, setOpen] = useState(defaultOpen);
  const d = story.score_detail ?? {};
  const urgent = story.urgency === "Record now";
  return (
    <article id={`story-${story.id}`} className={`group rounded-lg border bg-panel transition-colors ${urgent ? "border-live/50" : "border-line"} hover:border-muted/50`}>
      <button onClick={() => setOpen(!open)} className="flex w-full items-start gap-3 p-3 text-left" aria-expanded={open}>
        <ScorePill score={story.score} />
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-1.5">
            {story.labels.includes("Breaking news") && <span className="rounded bg-live px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">Breaking</span>}
            {story.competitions.slice(0, 2).map((c) => <CompBadge key={c} id={c} />)}
            <ConfBadge c={story.confirmation} />
            <Trend t={story.trend} />
          </div>
          <h3 className={`font-semibold leading-snug ${compact ? "text-sm" : "text-[15px]"}`}>
            {story.headline}
            {story.original_language && <span className="ml-1.5 rounded bg-panel-2 px-1 py-0.5 align-middle text-[10px] font-bold uppercase text-muted ring-1 ring-line" title={story.headline_original ? "Translated to English" : "Not yet translated"}>{story.headline_original ? `${story.original_language} → EN` : story.original_language}</span>}
          </h3>
          {faces.length > 0 && (
            <div className="mt-1.5 flex items-center gap-2">
              <div className="flex -space-x-2">{faces.slice(0, 4).map((p) => <Avatar key={p} name={p} img={images[p]} />)}</div>
              <span className="truncate text-xs">
                {speakers.length > 0 && <><span className="text-accent">🎙 {speakers.join(", ")}</span>{faces.length > speakers.length && " · "}</>}
                <span className="text-muted">{faces.filter((p) => !speakers.includes(p)).join(", ")}</span>
              </span>
            </div>
          )}
          <div className="mt-1 text-xs text-muted">
            {story.outlet_count} outlet{story.outlet_count === 1 ? "" : "s"} · first seen {ago(story.first_seen_at)} · updated {ago(story.last_updated_at)}
          </div>
        </div>
        {story.image_url && !open && <img src={story.image_url} alt="" className="hidden h-16 w-24 shrink-0 rounded-md object-cover sm:block" loading="lazy" />}
        <span className="mt-1 text-muted transition-transform group-aria-expanded:rotate-180" aria-hidden>{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="space-y-4 border-t border-line p-3 text-sm">
          {story.image_url && <img src={story.image_url} alt="" className="max-h-56 w-full rounded-md object-cover" loading="lazy" />}
          {story.summary && <p className="text-text/90">{story.summary}</p>}
          {story.headline_original && <p className="text-xs text-muted">Original ({story.original_language?.toUpperCase()}): <i>{story.headline_original}</i> · Translated by DeepL</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <h4 className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">Why it scores {story.score}</h4>
              <ul className="list-disc space-y-0.5 pl-4">{(d.reasons ?? []).map((r) => <li key={r}>{r}</li>)}</ul>
              <p className="mt-2 text-xs text-muted">Confidence: <b className="text-text">{d.confidence ?? "—"}</b> · Urgency: <b className="text-text">{story.urgency}</b> · {CATEGORY_LABELS[story.category]}</p>
            </div>
            <div className="space-y-1">
              {d.parts && (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).map((k) => (
                <div key={k} className="flex items-center gap-2 text-xs">
                  <span className="w-36 shrink-0 text-muted">{PART_LABELS[k]} <span className="opacity-60">{WEIGHTS[k] * 100}%</span></span>
                  <div className="h-1.5 flex-1 rounded bg-panel-2"><div className="h-full rounded bg-accent" style={{ width: `${d.parts![k]}%` }} /></div>
                  <span className="w-6 text-right tabular-nums">{d.parts![k]}</span>
                </div>
              ))}
              <p className="pt-1 text-[11px] text-muted">Viral potential is estimated from news coverage. Social engagement data is not connected yet.</p>
            </div>
          </div>
          {(faces.length > 0 || story.clubs.length > 0) && (
            <div className="flex flex-wrap gap-1.5">
              {[...faces, ...story.clubs].map((e) => (
                <a key={e} href={images[e]?.page_url ?? undefined} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-full bg-panel-2 py-0.5 pl-0.5 pr-2.5 text-xs ring-1 ring-line hover:ring-accent">
                  <Avatar name={e} img={images[e]} size={22} />{e}{speakers.includes(e) && <span className="text-accent">· speaking</span>}
                </a>
              ))}
              {story.labels.map((l) => <span key={l} className="rounded-full px-2 py-0.5 text-xs text-muted ring-1 ring-line">{l}</span>)}
            </div>
          )}
          {Object.keys(images).some((k) => [...faces, ...story.clubs].includes(k) && images[k].image_url) && (
            <p className="text-[11px] text-muted">Photos: Wikipedia / Wikimedia Commons (tap a name for source &amp; licence). Article photo: publisher feed.</p>
          )}
          <div>
            <h4 className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">Sources ({story.articles?.length ?? 0})</h4>
            <ul className="space-y-1">
              {(story.articles ?? []).sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? "")).map((a) => (
                <li key={a.id} className="flex gap-2 text-xs">
                  <span className="w-28 shrink-0 font-semibold">{a.sources?.name ?? a.source_id}</span>
                  <a href={a.url} target="_blank" rel="noopener noreferrer" className="flex-1 truncate text-info hover:underline">{a.title}</a>
                  <span className="shrink-0 text-muted">{fmtPT(a.published_at, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-md border border-dashed border-line p-2 text-xs text-muted">
            Debate angles, “why people are talking” and TikTok hooks arrive with AI analysis (Phase 2/4).
          </div>
          {onStatus && !story.is_sample && (
            <div className="flex flex-wrap gap-2">
              {([["in_production", "→ Production"], ["saved", "Save"], ["dismissed", "Dismiss"], ["archived", "Archive"]] as const).map(([s, label]) => (
                <button key={s} onClick={() => onStatus(story.id, { status: s })} className={`rounded-md px-3 py-1.5 text-xs font-semibold ring-1 ring-line hover:bg-panel-2 ${story.status === s ? "bg-panel-2 text-accent" : ""}`}>{label}</button>
              ))}
              {!story.editorial_override && <button onClick={() => onStatus(story.id, { editorial_override: true })} className="rounded-md px-3 py-1.5 text-xs font-semibold text-live ring-1 ring-live/40 hover:bg-live/10">Must cover (override)</button>}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
