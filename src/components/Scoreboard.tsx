"use client";
import { useEffect, useState } from "react";
import { fmtPT, ago } from "@/lib/time";

type M = { id: number; competition_code: string; utc_date: string; status: string; minute: number | null; home: string; away: string; home_crest: string | null; away_crest: string | null; home_score: number | null; away_score: number | null };
type Data = { matches: M[]; status: "live" | "not_configured" | "error"; error?: string; updatedAt: string | null };

const SHORT: Record<string, string> = { PL: "EPL", PD: "LIGA", SA: "SA", BL1: "BUN", FL1: "L1", CL: "UCL", WC: "WC", EC: "EURO", ELC: "CHAMP", DED: "ERE", PPL: "POR", BSA: "BRA" };
const isLive = (s: string) => s === "IN_PLAY" || s === "PAUSED" || s === "LIVE";
const order = (m: M) => (isLive(m.status) ? 0 : m.status === "FINISHED" ? 2 : 1);

function Crest({ src }: { src: string | null }) {
  // eslint-disable-next-line @next/next/no-img-element -- crests served by football-data.org
  return src ? <img src={src} alt="" className="h-4 w-4 object-contain" loading="lazy" /> : <span className="h-4 w-4" />;
}

export function Scoreboard({ sample = false }: { sample?: boolean }) {
  const [d, setD] = useState<Data | null>(null);
  const [comp, setComp] = useState<string | null>(null);
  useEffect(() => {
    if (sample) return;
    const load = () => fetch("/api/scores").then((r) => r.json()).then(setD).catch(() => setD({ matches: [], status: "error", error: "unreachable", updatedAt: null }));
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [sample]);

  if (sample || !d) return null;
  if (d.status === "not_configured") return <div className="border-b border-line px-4 py-2 text-xs text-muted md:px-6">Live scores off: add a free football-data.org key (FOOTBALL_DATA_API_KEY) in Vercel.</div>;

  const comps = [...new Set(d.matches.map((m) => m.competition_code))];
  const list = d.matches.filter((m) => !comp || m.competition_code === comp)
    .filter((m) => isLive(m.status) || m.status === "FINISHED" ? Date.now() - Date.parse(m.utc_date) < 20 * 3600e3 : true)
    .sort((a, b) => order(a) - order(b) || (order(a) === 2 ? b.utc_date.localeCompare(a.utc_date) : a.utc_date.localeCompare(b.utc_date)));
  const live = d.matches.filter((m) => isLive(m.status)).length;

  return (
    <section className="border-b border-line bg-ink" aria-label="Live scores">
      <div className="flex items-center gap-2 overflow-x-auto px-4 pt-2 text-xs md:px-6">
        <span className="font-display font-bold tracking-wider">SCORES</span>
        {live > 0 && <span className="flex items-center gap-1 font-bold text-live"><span className="pulse-dot h-1.5 w-1.5 rounded-full bg-live" />{live} LIVE</span>}
        <button onClick={() => setComp(null)} className={`font-bold ${!comp ? "text-accent" : "text-muted"}`}>ALL</button>
        {comps.map((c) => <button key={c} onClick={() => setComp(comp === c ? null : c)} className={`font-display font-bold ${comp === c ? "text-accent" : "text-muted hover:text-text"}`}>{SHORT[c] ?? c}</button>)}
        <span className={`ml-auto shrink-0 ${d.status === "error" ? "text-live" : "text-muted"}`}>{d.status === "error" ? `Scores stale (${d.error}) · ` : ""}updated {ago(d.updatedAt)}</span>
      </div>
      <div className="flex gap-2 overflow-x-auto px-4 py-2 md:px-6">
        {list.length === 0 && <span className="text-xs text-muted">No matches in the next 48 hours for these competitions.</span>}
        {list.map((m) => {
          const lv = isLive(m.status), done = m.status === "FINISHED";
          return (
            <div key={m.id} className={`w-44 shrink-0 rounded-md border px-2.5 py-1.5 text-xs ${lv ? "border-live/60 bg-live/5" : "border-line bg-panel"}`}>
              <div className="mb-1 flex justify-between text-[10px] font-bold tracking-wider">
                <span className="font-display text-muted">{SHORT[m.competition_code] ?? m.competition_code}</span>
                <span className={lv ? "text-live" : "text-muted"}>{lv ? (m.status === "PAUSED" ? "HT" : m.minute ? `${m.minute}'` : "LIVE") : done ? "FT" : fmtPT(m.utc_date, { weekday: "short", hour: "numeric", minute: "2-digit" })}</span>
              </div>
              {([[m.home, m.home_crest, m.home_score], [m.away, m.away_crest, m.away_score]] as const).map(([n, c, s], i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <Crest src={c} /><span className="flex-1 truncate">{n}</span><span className="font-display text-sm font-bold tabular-nums">{lv || done ? s ?? 0 : ""}</span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
