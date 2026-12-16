# Sources, APIs & Limitations

Status legend: ✅ live in code · 🟡 in code, URL not yet verified from production · ⏳ planned · ❌ not possible / not allowed

## News feeds (free, official RSS) — Phase 1
| Source | Tier | Lang | Status | Notes |
|---|---|---|---|---|
| BBC Sport (football, EPL, UCL, European) | 1 | en | 🟡 | Well-known public feeds |
| The Guardian (football, transfers) | 1 | en | 🟡 | Public RSS; Guardian Open Platform API (free key) is an option for full text |
| Sky Sports football | 1 | en | 🟡 | |
| ESPN soccer | 1 | en | 🟡 | |
| MARCA, AS, Mundo Deportivo | 2 | es | 🟡 | URLs change occasionally; watch Source Health |
| Gazzetta dello Sport | 1 | it | 🟡 | |
| L'Équipe | 1 | fr | 🟡 | |
| Kicker | 1 | de | 🟡 | |

Feeds could not be fetched from the development sandbox (network restricted), so all URLs are 🟡 until the first production run. The dashboard's **Source health** panel shows last success time and error for every source; fix or disable failing ones there and in `src/lib/sources.ts`.
Non-English headlines and summaries are translated to English with **DeepL API Free** ($0, 500k chars/month; app stops at 450k). Originals are kept and shown under each story. Without `DEEPL_API_KEY`, stories show in their original language with a language tag.

## Planned integrations
| Integration | Purpose | Cost | Key needed | Status |
|---|---|---|---|---|
| football-data.org | Fixtures, kickoff times, results, live scores for top leagues | Free tier (10 req/min, top competitions); paid tiers for more | Yes (free) | ⏳ |
| API-Football (api-sports.io) | Wider coverage incl. Saudi, MLS, Libertadores, lineups, player stats | Free 100 req/day; ~$19/mo Pro | Yes | ⏳ needs approval if paid |
| Anthropic API | Debate angles, "why it matters", translation, scripts, briefing summary | Pay per use (est. $5–20/mo with caching + thresholds) | Yes | ⏳ needs approval |
| Resend | Morning briefing + alert emails | Free 3,000 emails/mo | Yes | ⏳ |
| Web Push (VAPID) | Phone notifications (iPhone requires adding site to Home Screen, iOS 16.4+) | Free | Generated keys | ⏳ |
| Reddit API (r/soccer etc.) | Conversation velocity signals | Free for low-volume non-commercial use; terms apply | OAuth app | ⏳ |
| YouTube Data API | Video trend signals | Free quota (10k units/day) | Google API key | ⏳ |
| Google Trends | Search interest | No official public API; pytrends is unofficial | — | ⏳ evaluate (may skip) |
| Google News RSS | Broad headline discovery | Free | No | ⏳ |
| TikTok | Own account analytics | TikTok Display API gives limited own-video stats after app review; otherwise CSV/manual import | App review | ⏳ Phase 5 |
| X/Twitter | Romano/Ornstein posts | Official API costs $200+/mo (Basic); free tier is write-only | Paid | ❌ not recommended — rely on outlets that report their posts |
| Instagram | Club/player posts | Graph API only for accounts you manage | — | ❌ |

## Trusted reporters
Fabrizio Romano, David Ornstein, Simon Stone, Matt Law, Florian Plettenberg — mentions upgrade a rumour to "credible report" (`src/lib/sources.ts`).
