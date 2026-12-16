// Competitions, clubs and watchlist seed. Club affiliations for players are NOT
// stored here on purpose: they change, and must come from live data (see ROADMAP Phase 2).

export const COMPETITIONS: { id: string; name: string; short: string; keywords: string[] }[] = [
  { id: "premier-league", name: "Premier League", short: "EPL", keywords: ["premier league"] },
  { id: "la-liga", name: "La Liga", short: "LIGA", keywords: ["la liga", "laliga", "primera división", "primera division"] },
  { id: "serie-a", name: "Serie A", short: "SA", keywords: ["serie a"] },
  { id: "bundesliga", name: "Bundesliga", short: "BUN", keywords: ["bundesliga"] },
  { id: "ligue-1", name: "Ligue 1", short: "L1", keywords: ["ligue 1"] },
  { id: "champions-league", name: "Champions League", short: "UCL", keywords: ["champions league", "ucl", "liga de campeones", "champions"] },
  { id: "europa-league", name: "Europa League", short: "UEL", keywords: ["europa league"] },
  { id: "conference-league", name: "Conference League", short: "UECL", keywords: ["conference league"] },
  { id: "world-cup", name: "FIFA World Cup", short: "WC", keywords: ["world cup", "mundial", "coppa del mondo", "weltmeisterschaft"] },
  { id: "euros", name: "European Championship", short: "EURO", keywords: ["euro 2028", "european championship"] },
  { id: "copa-america", name: "Copa América", short: "CA", keywords: ["copa america", "copa américa"] },
  { id: "afcon", name: "Africa Cup of Nations", short: "AFCON", keywords: ["afcon", "africa cup of nations"] },
  { id: "club-world-cup", name: "FIFA Club World Cup", short: "CWC", keywords: ["club world cup"] },
  { id: "libertadores", name: "Copa Libertadores", short: "LIB", keywords: ["libertadores"] },
  { id: "saudi-pro-league", name: "Saudi Pro League", short: "SPL", keywords: ["saudi pro league", "al nassr", "al hilal", "al ittihad", "al ahli"] },
  { id: "mls", name: "MLS", short: "MLS", keywords: ["mls", "major league soccer", "inter miami"] },
];

export type ClubSeed = { name: string; competition: string; aliases?: string[] };
export const CLUBS: ClubSeed[] = [
  ...["Arsenal", "Chelsea", "Liverpool", "Manchester United", "Manchester City", "Tottenham", "Newcastle", "Aston Villa"].map((n) => ({ name: n, competition: "premier-league" })),
  ...["Real Madrid", "Barcelona", "Atlético Madrid"].map((n) => ({ name: n, competition: "la-liga" })),
  ...["Juventus", "AC Milan", "Inter Milan", "Napoli", "Roma"].map((n) => ({ name: n, competition: "serie-a" })),
  ...["Paris Saint-Germain", "Marseille", "Monaco", "Lyon"].map((n) => ({ name: n, competition: "ligue-1" })),
  ...["Bayern Munich", "Borussia Dortmund", "Bayer Leverkusen", "RB Leipzig"].map((n) => ({ name: n, competition: "bundesliga" })),
  { name: "Inter Miami", competition: "mls" },
  { name: "Al Nassr", competition: "saudi-pro-league" },
  { name: "Al Hilal", competition: "saudi-pro-league" },
  ...["Santos", "Flamengo", "Boca Juniors", "River Plate"].map((n) => ({ name: n, competition: "libertadores" })),
].map((c) => ({
  ...c,
  aliases: ({
    "Manchester United": ["man utd", "man united"], "Manchester City": ["man city"], "Tottenham": ["spurs"],
    "Barcelona": ["barça", "barca"], "Atlético Madrid": ["atletico madrid", "atlético", "atleti"],
    "Inter Milan": ["inter "], "AC Milan": ["milan"], "Paris Saint-Germain": ["psg"], "Bayern Munich": ["bayern"],
    "Borussia Dortmund": ["dortmund", "bvb"], "Bayer Leverkusen": ["leverkusen"], "Newcastle": ["newcastle"],
  } as Record<string, string[]>)[c.name] ?? [],
}));

export const PRIORITY_PEOPLE: { name: string; kind: "player" | "manager" | "executive"; aliases?: string[] }[] = [
  ...[
    "Cristiano Ronaldo", "Lionel Messi", "Neymar", "Kylian Mbappé", "Vinícius Júnior", "Jude Bellingham", "Erling Haaland",
    "Lamine Yamal", "Mohamed Salah", "Bukayo Saka", "Cole Palmer", "Pedri", "Gavi", "Rodri", "Jamal Musiala", "Florian Wirtz",
    "Harry Kane", "Phil Foden", "Raphinha", "Robert Lewandowski", "Endrick", "Arda Güler", "Federico Valverde",
    "Khvicha Kvaratskhelia", "Victor Osimhen", "Ousmane Dembélé", "Lautaro Martínez", "Julián Álvarez", "Luis Díaz", "Bruno Fernandes",
  ].map((name) => ({ name, kind: "player" as const })),
];

const SURNAME_ALIASES: Record<string, string[]> = {
  "Cristiano Ronaldo": ["ronaldo"], "Lionel Messi": ["messi"], "Kylian Mbappé": ["mbappe", "mbappé"],
  "Vinícius Júnior": ["vinicius", "vinícius", "vini jr"], "Jude Bellingham": ["bellingham"], "Erling Haaland": ["haaland"],
  "Lamine Yamal": ["yamal"], "Mohamed Salah": ["salah"], "Bukayo Saka": ["saka"], "Cole Palmer": ["palmer"],
  "Jamal Musiala": ["musiala"], "Florian Wirtz": ["wirtz"], "Harry Kane": ["kane"], "Phil Foden": ["foden"],
  "Robert Lewandowski": ["lewandowski"], "Arda Güler": ["guler", "güler"], "Federico Valverde": ["valverde"],
  "Khvicha Kvaratskhelia": ["kvaratskhelia", "kvara"], "Victor Osimhen": ["osimhen"], "Ousmane Dembélé": ["dembele", "dembélé"],
  "Lautaro Martínez": ["lautaro"], "Julián Álvarez": ["julian alvarez", "julián álvarez"], "Luis Díaz": ["luis diaz", "luis díaz"],
  "Bruno Fernandes": ["bruno fernandes"],
};
for (const p of PRIORITY_PEOPLE) p.aliases = SURNAME_ALIASES[p.name] ?? [];
