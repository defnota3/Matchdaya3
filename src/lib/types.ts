import type { Category, Confirmation } from "./classify";
import type { ScoreResult } from "./score";

export type StoryRow = {
  id: string;
  headline: string;
  summary: string | null;
  image_url: string | null;
  competitions: string[];
  clubs: string[];
  people: string[];
  speakers?: string[];
  labels: string[];
  category: Category;
  confirmation: Confirmation;
  first_seen_at: string;
  last_updated_at: string;
  outlet_count: number;
  article_count: number;
  best_tier: 1 | 2 | 3;
  score: number;
  score_tier: ScoreResult["tier"];
  score_detail: Partial<ScoreResult>;
  trend: ScoreResult["trend"];
  urgency: ScoreResult["urgency"];
  editorial_override: boolean;
  status: "active" | "saved" | "dismissed" | "archived" | "in_production";
  is_sample: boolean;
  original_language?: string | null;
  headline_original?: string | null;
  articles?: ArticleRow[];
};

export type ArticleRow = {
  id: string;
  story_id: string;
  source_id: string;
  url: string;
  title: string;
  title_original?: string | null;
  published_at: string | null;
  fetched_at: string;
  sources?: { name: string; tier: number } | null;
};

export type SourceRow = {
  id: string; name: string; url: string; tier: number; language: string; enabled: boolean;
  last_attempt_at: string | null; last_success_at: string | null; last_error: string | null;
  consecutive_failures: number; last_item_count: number | null;
};
