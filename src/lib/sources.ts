// Registry of news sources. Only official RSS feeds that publishers offer for
// public use. Reliability tiers drive confirmation labelling and scoring.
// Tier 1 = top-tier outlet / official; 2 = established outlet; 3 = aggregator / tabloid.

export type Source = {
  id: string;
  name: string;
  url: string;
  tier: 1 | 2 | 3;
  language: "en" | "es" | "it" | "fr" | "de" | "pt";
  defaultCompetition?: string; // used when the feed is league-specific
};

export const SOURCES: Source[] = [
  { id: "bbc-football", name: "BBC Sport", url: "https://feeds.bbci.co.uk/sport/football/rss.xml", tier: 1, language: "en" },
  { id: "bbc-pl", name: "BBC Sport", url: "https://feeds.bbci.co.uk/sport/football/premier-league/rss.xml", tier: 1, language: "en", defaultCompetition: "premier-league" },
  { id: "bbc-ucl", name: "BBC Sport", url: "https://feeds.bbci.co.uk/sport/football/champions-league/rss.xml", tier: 1, language: "en", defaultCompetition: "champions-league" },
  { id: "bbc-europe", name: "BBC Sport", url: "https://feeds.bbci.co.uk/sport/football/european/rss.xml", tier: 1, language: "en" },
  { id: "guardian-football", name: "The Guardian", url: "https://www.theguardian.com/football/rss", tier: 1, language: "en" },
  { id: "guardian-transfers", name: "The Guardian", url: "https://www.theguardian.com/football/transfer-window/rss", tier: 1, language: "en" },
  { id: "sky-football", name: "Sky Sports", url: "https://www.skysports.com/rss/12040", tier: 1, language: "en" },
  { id: "espn-soccer", name: "ESPN", url: "https://www.espn.com/espn/rss/soccer/news", tier: 1, language: "en" },
  { id: "marca-futbol", name: "MARCA", url: "https://e00-marca.uecdn.es/rss/futbol/primera-division.xml", tier: 2, language: "es", defaultCompetition: "la-liga" },
  { id: "as-futbol", name: "AS", url: "https://feeds.as.com/mrss-s/pages/as/site/as.com/section/futbol/portada/", tier: 2, language: "es" },
  { id: "md-barca", name: "Mundo Deportivo", url: "https://www.mundodeportivo.com/rss/futbol/fc-barcelona", tier: 2, language: "es", defaultCompetition: "la-liga" },
  { id: "gazzetta-calcio", name: "Gazzetta dello Sport", url: "https://www.gazzetta.it/rss/calcio.xml", tier: 1, language: "it" },
  { id: "lequipe-foot", name: "L'Équipe", url: "https://dwh.lequipe.fr/api/edito/rss?path=/Football/", tier: 1, language: "fr" },
  { id: "kicker-news", name: "Kicker", url: "https://newsfeed.kicker.de/news/fussball", tier: 1, language: "de" },
];

// Journalists whose reports are treated as "credible report" even before confirmation.
export const TRUSTED_REPORTERS = ["Fabrizio Romano", "David Ornstein", "Simon Stone", "Matt Law", "Florian Plettenberg"];
