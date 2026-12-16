import { COMPETITIONS } from "@/lib/taxonomy";
import { CONFIRMATION_LABELS, type Confirmation } from "@/lib/classify";

export function CompBadge({ id }: { id: string }) {
  const c = COMPETITIONS.find((x) => x.id === id);
  return <span className="rounded bg-panel-2 px-1.5 py-0.5 font-display text-[11px] font-bold tracking-wider text-muted ring-1 ring-line">{c?.short ?? id}</span>;
}

const confStyle: Record<Confirmation, string> = {
  confirmed: "text-ok ring-ok/40", credible_report: "text-info ring-info/40", rumour: "text-warn ring-warn/40",
  speculation: "text-muted ring-line", unverified: "text-live ring-live/40",
};
export function ConfBadge({ c }: { c: Confirmation }) {
  return <span className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ring-1 ${confStyle[c]}`}>{CONFIRMATION_LABELS[c]}</span>;
}

export function ScorePill({ score }: { score: number }) {
  const cls = score >= 85 ? "bg-live text-white" : score >= 70 ? "bg-accent text-ink" : score >= 55 ? "bg-panel-2 text-text ring-1 ring-line" : "bg-transparent text-muted ring-1 ring-line";
  return <span title="Editorial opportunity score (0–100)" className={`inline-flex min-w-9 justify-center rounded px-1.5 py-0.5 font-display text-sm font-bold tabular-nums ${cls}`}>{score}</span>;
}

export function Trend({ t }: { t: "rising" | "peaking" | "fading" }) {
  const m = { rising: ["▲", "text-accent", "Rising"], peaking: ["■", "text-warn", "Peaking"], fading: ["▼", "text-muted", "Fading"] }[t];
  return <span className={`text-xs font-medium ${m[1]}`}>{m[0]} {m[2]}</span>;
}

export function SectionTitle({ n, children, hint }: { n?: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="mb-3 flex items-baseline gap-3">
      {n && <span className="font-display text-sm font-bold text-accent">{n}</span>}
      <h2 className="font-display text-xl font-bold uppercase tracking-wide">{children}</h2>
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </div>
  );
}
