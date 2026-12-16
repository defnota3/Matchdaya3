import { CLUBS, COMPETITIONS, PRIORITY_PEOPLE } from "./taxonomy";
import { TRUSTED_REPORTERS, type Source } from "./sources";

export type Confirmation = "confirmed" | "credible_report" | "rumour" | "speculation" | "unverified";
export type Category = "opinion_debate" | "match_reaction" | "breaking_transfer" | "storytelling_history" | "culture_humor";

export const CATEGORY_LABELS: Record<Category, string> = {
  opinion_debate: "Opinions & Debates",
  match_reaction: "Match & Player Reactions",
  breaking_transfer: "Breaking & Transfers",
  storytelling_history: "Storytelling & History",
  culture_humor: "Culture & Humor",
};

export const CONFIRMATION_LABELS: Record<Confirmation, string> = {
  confirmed: "Confirmed", credible_report: "Credible report", rumour: "Rumour", speculation: "Speculation", unverified: "Unverified",
};

const has = (t: string, words: string[]) => words.some((w) => t.includes(w));

const W = {
  confirmed: ["confirmed", "official", "completes", "completed", "signs ", "signed", "announces", "appointed", "sacked", "here we go", "oficial", "ufficiale", "officiel", "offiziell", "unveiled"],
  rumour: ["linked", "rumour", "rumor", "eye ", "eyeing", "considering", "interest in", "target", "could ", "might ", "set to", "in talks", "monitoring", "approach", "bid for"],
  speculation: ["what if", "should ", "could be", "why ", "is it time", "verdict", "analysis", "opinion", "column"],
  transfer: ["transfer", "signs", "signing", "deal", "bid", "fee", "loan", "contract", "release clause", "fichaje", "calciomercato", "mercato", "wechsel", "here we go"],
  match: ["win", "beat", "draw", "defeat", "loss", "thrash", "hat-trick", "hat trick", "scores", "goal", "red card", "penalty", "var", "player ratings", "comeback", " v ", " vs "],
  history: ["record", "history", "historic", "first time", "milestone", "all-time", "years ago", "legend", "since 19", "since 20"],
  humor: ["funny", "viral", "meme", "bizarre", "hilarious", "fans react", "celebration", "tiktok", "prank", "mascot"],
  debate: ["criticis", "slams", "hits back", "row", "controvers", "debate", "should", "blame", "furious", "ban", "outrage", "var", "ballon d'or", "best player", "goat", "question", "pressure", "crisis"],
  breaking: ["breaking", "sacked", "dies", "died", "injury", "injured", "ruled out", "resigns", "appointed", "banned", "arrested"],
};

export type Classification = {
  competitions: string[];
  clubs: string[];
  people: string[];
  speakers: string[]; // people quoted / speaking in the headline
  confirmation: Confirmation;
  category: Category;
  labels: string[];
};

export function classify(title: string, summary: string, source: Pick<Source, "tier" | "defaultCompetition">): Classification {
  const t = ` ${title} ${summary} `.toLowerCase();
  const competitions = COMPETITIONS.filter((c) => has(t, c.keywords)).map((c) => c.id);
  const clubs = CLUBS.filter((c) => has(t, [c.name.toLowerCase(), ...(c.aliases ?? [])])).map((c) => c.name);
  const people = PRIORITY_PEOPLE.filter((p) => has(t, [p.name.toLowerCase(), ...(p.aliases ?? [])])).map((p) => p.name);
  // infer competition from clubs if none found explicitly
  for (const club of clubs) {
    const comp = CLUBS.find((c) => c.name === club)?.competition;
    if (comp && !competitions.includes(comp)) competitions.push(comp);
  }
  if (!competitions.length && source.defaultCompetition) competitions.push(source.defaultCompetition);

  const trustedReporter = TRUSTED_REPORTERS.some((r) => t.includes(r.toLowerCase()));
  let confirmation: Confirmation;
  if (has(t, W.confirmed) && source.tier === 1) confirmation = "confirmed";
  else if (has(t, W.rumour)) confirmation = trustedReporter || source.tier === 1 ? "credible_report" : "rumour";
  else if (has(t, W.speculation)) confirmation = "speculation";
  else confirmation = source.tier === 1 ? "credible_report" : source.tier === 2 ? "credible_report" : "unverified";
  // "Confirmed" requires a tier-1 outlet using confirmation language; tier 2 claims are downgraded.
  if (has(t, W.confirmed) && source.tier !== 1) confirmation = "credible_report";

  const labels: string[] = [];
  if (has(t, W.breaking)) labels.push("Breaking news");
  if (has(t, W.transfer)) labels.push("Transfer news");
  if (has(t, W.debate)) labels.push("Debate worthy");
  if (has(t, ["controvers", "var", "row", "outrage", "red card", "ban"])) labels.push("Controversial");
  if (has(t, W.history)) labels.push(t.includes("record") ? "Record breaking" : "Historic moment");
  if (has(t, W.humor)) labels.push("Funny moment");
  if (has(t, ["sacked", "manager", "head coach", "appointed", "resigns"])) labels.push("Managerial development");
  if (has(t, ["tactic", "formation", "pressing", "system"])) labels.push("Tactical discussion");
  if (has(t, W.match) && people.length) labels.push("Player performance");

  let category: Category = "opinion_debate";
  if (has(t, W.humor)) category = "culture_humor";
  else if (has(t, W.history)) category = "storytelling_history";
  else if (has(t, W.transfer) || has(t, W.breaking)) category = "breaking_transfer";
  else if (has(t, W.match)) category = "match_reaction";
  else if (has(t, W.debate) || has(t, W.speculation)) category = "opinion_debate";
  else category = "match_reaction";

  return { competitions, clubs, people, speakers: findSpeakers(title, people), confirmation, category, labels: [...new Set(labels)] };
}

const SPEECH = /\b(says|said|admits|claims|insists|reveals|warns|slams|blasts|hits back|responds|tells|explains|vows|urges|praises|criticises|criticizes|questions|jokes|believes)\b/i;

/** People who are speaking in a headline: "X says…", "X: '…'", "'…' – X". */
export function findSpeakers(title: string, people: string[]): string[] {
  const t = title.toLowerCase();
  return people.filter((name) => {
    const p = PRIORITY_PEOPLE.find((x) => x.name === name);
    const forms = [name.toLowerCase(), ...(p?.aliases ?? [])];
    return forms.some((f) => {
      const i = t.indexOf(f);
      if (i < 0) return false;
      const after = title.slice(i + f.length, i + f.length + 25);
      const before = title.slice(Math.max(0, i - 4), i);
      return SPEECH.test(after.split(/\s+/).slice(0, 3).join(" ")) || /^\s*:/.test(after) || /[\u2013\u2014-]\s*$/.test(before);
    });
  });
}
