"use client";
import { useEffect, useState } from "react";
import type { StoryRow } from "@/lib/types";
import { COMPETITIONS } from "@/lib/taxonomy";

export function Ticker({ stories, onOpen }: { stories: StoryRow[]; onOpen: (id: string) => void }) {
  const items = stories.slice(0, 20);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || items.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), 6000);
    return () => clearInterval(t);
  }, [paused, items.length]);
  if (!items.length) return <div className="border-y border-line bg-panel px-4 py-2 text-sm text-muted">No headlines yet.</div>;
  const s = items[i % items.length];
  const comp = COMPETITIONS.find((c) => c.id === s.competitions[0]);
  const flag = s.labels.includes("Breaking news") ? ["BREAKING", "bg-live text-white"] : s.confirmation === "confirmed" ? ["CONFIRMED", "bg-ok text-ink"] : s.trend === "rising" ? ["DEVELOPING", "bg-warn text-ink"] : ["LATEST", "bg-panel-2 text-muted"];
  return (
    <div className="flex items-stretch border-y border-line bg-panel text-sm" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="flex items-center gap-2 bg-accent px-3 font-display font-extrabold tracking-wider text-ink">
        <span className="pulse-dot h-2 w-2 rounded-full bg-ink" /> LIVE WIRE
      </div>
      <button key={s.id} onClick={() => onOpen(s.id)} className="ticker-in flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left hover:bg-panel-2">
        <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider ${flag[1]}`}>{flag[0]}</span>
        {comp && <span className="shrink-0 font-display font-bold text-muted">{comp.short}</span>}
        <span className="truncate">{s.headline}</span>
      </button>
      <div className="flex items-center gap-1 px-2 text-muted">
        <button aria-label="Previous headline" onClick={() => setI((x) => (x - 1 + items.length) % items.length)} className="px-1.5 hover:text-text">‹</button>
        <button aria-label={paused ? "Play ticker" : "Pause ticker"} onClick={() => setPaused(!paused)} className="w-5 hover:text-text">{paused ? "▶" : "❚❚"}</button>
        <button aria-label="Next headline" onClick={() => setI((x) => (x + 1) % items.length)} className="px-1.5 hover:text-text">›</button>
        <span className="hidden w-12 text-right text-xs tabular-nums sm:inline">{(i % items.length) + 1}/{items.length}</span>
      </div>
    </div>
  );
}
