// Matchday A3 editorial scoring model (see EDITORIAL.md).
// Phase 1 uses only signals we can actually measure from news feeds:
// outlet count, source tier, recency, watchlist hits and story labels.
// Social engagement (views/likes/shares) is NOT available yet, so viral
// potential is an ESTIMATE and is labelled as such everywhere it is shown.

import type { Category, Confirmation } from "./classify";

export const WEIGHTS = { viral: 0.3, debate: 0.25, timeliness: 0.2, significance: 0.15, audience: 0.1 } as const;

export type ScoreInput = {
  firstSeenAt: string;
  lastUpdatedAt: string;
  outletCount: number;       // distinct publishers covering the story
  articleCount: number;
  bestTier: 1 | 2 | 3;
  priorityPeople: number;    // watchlist players mentioned
  bigClubs: number;          // priority clubs mentioned
  labels: string[];
  category: Category;
  confirmation: Confirmation;
  override?: boolean;        // editorial override for major events
  now?: number;
};

export type ScoreResult = {
  total: number;
  tier: "priority" | "strong" | "secondary" | "low";
  parts: Record<keyof typeof WEIGHTS, number>;
  reasons: string[];
  confidence: "low" | "medium" | "high";
  trend: "rising" | "peaking" | "fading";
  urgency: "Record now" | "Today" | "This week" | "Optional";
  viralIsEstimate: true;
};

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export function scoreStory(s: ScoreInput): ScoreResult {
  const now = s.now ?? Date.now();
  const ageH = (now - Date.parse(s.firstSeenAt)) / 3600e3;
  const sinceUpdateH = (now - Date.parse(s.lastUpdatedAt)) / 3600e3;
  const L = (l: string) => s.labels.includes(l);
  const reasons: string[] = [];

  // Viral potential (estimate): breadth of coverage + star power + "shareable" labels
  let viral = 15 + Math.min(s.outletCount - 1, 4) * 12 + Math.min(s.priorityPeople, 2) * 15 + Math.min(s.bigClubs, 2) * 6;
  if (L("Funny moment")) viral += 15;
  if (L("Controversial")) viral += 10;
  if (L("Record breaking") || L("Historic moment")) viral += 8;
  if (s.outletCount > 1) reasons.push(`Covered by ${s.outletCount} independent outlets`);
  if (s.priorityPeople) reasons.push(`Involves ${s.priorityPeople} watchlist player(s)`);

  // Debate potential
  let debate = 20 + (L("Debate worthy") ? 35 : 0) + (L("Controversial") ? 25 : 0) + (L("Managerial development") ? 15 : 0) + (L("Tactical discussion") ? 10 : 0);
  if (s.category === "opinion_debate") debate += 10;
  if (s.priorityPeople) debate += 10;
  if (debate >= 60) reasons.push("Strong argument potential (controversy / debate signals)");

  // Timeliness: fresh and still being updated
  let timeliness = ageH < 3 ? 100 : ageH < 8 ? 85 : ageH < 16 ? 65 : ageH < 30 ? 45 : ageH < 72 ? 20 : 5;
  if (sinceUpdateH < 2 && ageH > 3) { timeliness = Math.max(timeliness, 75); reasons.push("New developments in the last 2 hours"); }

  // Significance
  const significance = 25 + (s.bestTier === 1 ? 20 : 0) + (L("Breaking news") ? 25 : 0) + (L("Record breaking") || L("Historic moment") ? 20 : 0) + (s.confirmation === "confirmed" ? 10 : 0);
  if (L("Breaking news")) reasons.push("Breaking news signal");

  // Audience relevance (Phase 5 will learn this from real TikTok results)
  const audience = 30 + Math.min(s.priorityPeople, 2) * 20 + Math.min(s.bigClubs, 2) * 12;

  const parts = { viral: clamp(viral), debate: clamp(debate), timeliness: clamp(timeliness), significance: clamp(significance), audience: clamp(audience) };
  let total = clamp(
    parts.viral * WEIGHTS.viral + parts.debate * WEIGHTS.debate + parts.timeliness * WEIGHTS.timeliness +
    parts.significance * WEIGHTS.significance + parts.audience * WEIGHTS.audience,
  );
  if (s.override) { total = Math.max(total, 90); reasons.unshift("Editorial override: must cover"); }

  const tier = total >= 85 ? "priority" : total >= 70 ? "strong" : total >= 55 ? "secondary" : "low";
  const confidence = s.outletCount >= 3 && s.bestTier === 1 ? "high" : s.outletCount >= 2 || s.bestTier === 1 ? "medium" : "low";
  // Trend from coverage velocity: articles per hour since first seen
  const velocity = s.articleCount / Math.max(ageH, 0.5);
  const trend = sinceUpdateH < 3 && (velocity > 0.5 || s.articleCount >= 3) ? "rising" : sinceUpdateH < 10 ? "peaking" : "fading";
  const urgency = tier === "priority" || (tier === "strong" && trend === "rising") ? "Record now" : tier === "strong" ? "Today" : tier === "secondary" ? "This week" : "Optional";
  if (!reasons.length) reasons.push("Single-outlet report with limited signals so far");

  return { total, tier, parts, reasons, confidence, trend, urgency, viralIsEstimate: true };
}
