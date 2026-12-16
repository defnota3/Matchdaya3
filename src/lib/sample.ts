// SAMPLE DATA — used ONLY when the database is not configured, so the layout can be
// previewed. Every item is flagged is_sample and the UI shows a SAMPLE DATA banner.
// Headlines are deliberately generic and are NOT real news.
import { scoreStory } from "./score";
import type { StoryRow } from "./types";
import type { Category, Confirmation } from "./classify";

const h = (n: number) => new Date(Date.now() - n * 3600e3).toISOString();
let i = 0;
function s(headline: string, category: Category, confirmation: Confirmation, comps: string[], clubs: string[], people: string[], labels: string[], ageH: number, outlets: number): StoryRow {
  const r = scoreStory({ firstSeenAt: h(ageH), lastUpdatedAt: h(Math.min(ageH, 0.5)), outletCount: outlets, articleCount: outlets + 1, bestTier: 1, priorityPeople: people.length, bigClubs: clubs.length, labels, category, confirmation });
  return {
    id: `sample-${++i}`, headline: `[Sample] ${headline}`, summary: "Sample summary text. Connect the database to see real stories from live sources.", image_url: null,
    competitions: comps, clubs, people, labels, category, confirmation, first_seen_at: h(ageH), last_updated_at: h(Math.min(ageH, 0.5)),
    outlet_count: outlets, article_count: outlets + 1, best_tier: 1, score: r.total, score_tier: r.tier, score_detail: r, trend: r.trend, urgency: r.urgency,
    editorial_override: false, status: "active", is_sample: true, speakers: [],
    articles: [{ id: `a${i}`, story_id: `sample-${i}`, source_id: "sample", url: "#", title: "Sample source", published_at: h(ageH), fetched_at: h(ageH), sources: { name: "Sample Outlet", tier: 1 } }],
  };
}

export const SAMPLE_STORIES: StoryRow[] = [
  s("Manager under pressure after third straight defeat — fans debate if it's time for a change", "opinion_debate", "credible_report", ["premier-league"], ["Manchester United"], [], ["Debate worthy", "Managerial development"], 2, 4),
  s("Star forward scores hat-trick in Champions League comeback", "match_reaction", "confirmed", ["champions-league"], ["Real Madrid"], ["Kylian Mbappé"], ["Player performance"], 6, 5),
  s("Club confirms signing of young midfielder on five-year deal", "breaking_transfer", "confirmed", ["la-liga"], ["Barcelona"], [], ["Transfer news", "Breaking news"], 1, 3),
  s("Teenager becomes youngest player to reach league milestone", "storytelling_history", "confirmed", ["la-liga"], ["Barcelona"], ["Lamine Yamal"], ["Record breaking"], 9, 3),
  s("VAR decision sparks row after late penalty in derby", "opinion_debate", "credible_report", ["serie-a"], ["Inter Milan", "AC Milan"], [], ["Controversial", "Debate worthy"], 3, 3),
  s("Striker linked with summer move as contract talks stall", "breaking_transfer", "rumour", ["bundesliga"], ["Bayern Munich"], ["Harry Kane"], ["Transfer news"], 12, 1),
  s("Mascot steals the show with viral touchline celebration", "culture_humor", "confirmed", ["mls"], ["Inter Miami"], [], ["Funny moment"], 5, 2),
];
