# ESPN Data Dashboard

Demo site for [Public-ESPN-API](https://github.com/ethanwheatthin/Public-ESPN-API): an API explorer plus four live dashboards, built with SvelteKit 2 (Svelte 5 runes), Tailwind 4 + daisyUI 5, and ECharts.

**Design:** warm paper background (`#F8F7F3`), ink text (`#1A1915`), one field-green accent (`#1E5E46`) and orange (`#C2410C`) reserved for live games. Newsreader for page titles, Inter for UI, JetBrains Mono for URLs and JSON. Tokens live in `src/app.css` (`@theme`).

**Live site:** https://public-espn-api.ethanwheatthin-dev.workers.dev/

All data is fetched **live from ESPN in the browser** — no backend, no keys, no caching. ESPN's APIs are unofficial and may change; not affiliated with ESPN.

## Run

```bash
npm install
npm run dev       # http://localhost:5173
npm run check     # svelte-check / TypeScript
npm run build     # static output in build/
```

Docker (from the repo root): `docker compose up --build dashboard` → http://localhost:8080

Cloudflare: see [Deploy to Cloudflare](#deploy-to-cloudflare).

## Deploy to Cloudflare

The build is a static site, served by Cloudflare Workers static assets (`wrangler.jsonc`). Client-side routes fall back to `index.html` (`not_found_handling: "single-page-application"`), and `static/_headers` caches hashed assets for a year.

**Git-connected build (Cloudflare dashboard → Workers & Pages → Create → Import a repository):**

| Setting | Value |
|---------|-------|
| Root directory | `dashboard` |
| Build command | `npm ci && npm run build` |
| Deploy command | `npx wrangler deploy` |

If the root directory is left at the repo root, use this single deploy command instead (Workers Builds ignores the `build` section of `wrangler.jsonc`):

```bash
cd dashboard && npm ci && npm run build && npx wrangler deploy
```
| Node version | `22` (from `dashboard/.node-version`) |

No environment variables or secrets are needed.

**From your machine:**

```bash
cd dashboard
npx wrangler login     # once
npm run deploy         # build + wrangler deploy
npm run cf:dev         # serve the build locally on Cloudflare's runtime
```

The production Worker is `public-espn-api`, which serves https://public-espn-api.ethanwheatthin-dev.workers.dev/. Every push to `main` redeploys it. Rename the Worker by changing `name` in `wrangler.jsonc`, which must match the Worker's name in Cloudflare.

## Pages

| Route | Data source |
|-------|-------------|
| `/explorer` | Any endpoint in `src/lib/api/endpoints.ts` (`ENDPOINTS`) |
| `/dashboard/scores` | `site.api.espn.com/apis/site/v2/sports/{sport}/{league}/scoreboard?dates=YYYYMMDD` |
| `/dashboard/standings` | `site.api.espn.com/apis/v2/sports/{sport}/{league}/standings?level=1\|2\|3` (note `/apis/v2/`, not `/apis/site/v2/`) |
| `/dashboard/stats` | `site.web.api.espn.com/apis/common/v3/sports/{sport}/{league}/statistics/byathlete?sort=cat.stat:desc` |
| `/news` | `now.core.api.espn.com/v1/sports/news`, or `site/v2/.../{league}/news` per league |

## Structure

```
src/
├── lib/
│   ├── api/
│   │   ├── espnClient.ts          # fetch wrapper (typed results), debounce, visibility-aware poll, date helpers
│   │   ├── endpoints.ts           # base URLs, sports/leagues, Explorer endpoint catalog, CDN asset URLs
│   │   ├── leagues.generated.json # league slugs from docs/data/leagues.json
│   │   └── sportsData.ts          # raw ESPN types + normalizers (scoreboard, standings, byathlete, news, teams)
│   ├── charts/                    # ECharts option builders (tree-shaken echarts/core)
│   ├── components/                # Chart, ScoreCard, StandingsTable, LeaguePicker, TeamLogo, StateBox
│   └── utils/highlightJson.ts
└── routes/                        # explorer, dashboard/{scores,standings,stats}, news
```

Regenerate the league list after refreshing `docs/data/leagues.json`:

```bash
python3 - <<'PY'
import json, re
d = json.load(open('../docs/data/leagues.json'))['sports']
out = {s: [re.search(r'/leagues/([^/?]+)', i['$ref']).group(1) for i in v.get('items', [])] for s, v in d.items()}
json.dump(out, open('src/lib/api/leagues.generated.json', 'w'), indent=1)
PY
```

## Notes

- Normalizers in `sportsData.ts` are defensive — ESPN shapes differ by sport (e.g. team vs athlete competitors, two `byathlete` layouts).
- If ESPN ever blocks cross-origin requests, route calls through the Nginx container (it already proxies `/api/` to the Django service) or add a proxy location for `site.api.espn.com`.
