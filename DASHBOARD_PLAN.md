# ESPN Data Dashboard — Implementation Plan

> **For Hermes:** Use subagent-driven-development skill to implement this plan task-by-task.

**Goal:** Build a demo website that lets users explore ESPN's sports data through both an interactive API playground and curated visualization examples, demonstrating what developers can build on top of the Public-ESPN-API.

**Architecture:** Single-page app (SvelteKit) served from the espn_service Django backend. The existing `espn_service` already has a clean REST API with OpenAPI docs via drf-spectacular — we wrap it in a polished frontend that adds:
1. **Live Explorer** — Swagger-like interface where users pick sport → league → endpoint, tweak query params, see responses, and visualize results
2. **Visualization Gallery** — 3-4 example dashboards showing what can be built (live scores, player stats, standings, news)

**Tech Stack:**
- Frontend: SvelteKit + TypeScript (lightweight, great DX, small bundle)
- Charts: Apache ECharts (free, beautiful, handles sports data well)
- Backend: Reuses existing `espn_service` Django app as API proxy
- Styling: DaisyUI + TailwindCSS (clean component library)
- Deployment: Static export for the frontend; Docker compose to run both together

---

## Scope & Features

### In Scope ✅
1. **Live Explorer** — Sport selector, league picker, endpoint browser, param editor, live response viewer with JSON syntax highlighting
2. **Visualizer** — Toggle between raw JSON and chart view for supported endpoints (scoreboard → live scoreboard viz; standings → league table; athlete stats → bar/radar charts)
3. **Dashboard Examples** — 3 standalone demos that ingest ESPN data periodically and render rich views:
   - **Live Scoreboard**: Real-time scores with team logos, scores, period-by-period breakdown
   - **Standings Dashboard**: Conference/division standings with visual progress bars
   - **Player Stats Explorer**: Compare athletes by stat category with interactive charts
4. **News Feed** — Pulls from now.core.api.espn.com, rendered as a scrollable feed with article cards
5. Responsive design for mobile/tablet/desktop

### Out of Scope ❌ (v1)
- User authentication/account system
- Data caching/ingestion beyond live requests (no persistent DB layer for the frontend)
- Fantasy sports data
- Betting/odds visualizations (can be added later from existing espn_service endpoints)
- Dark mode toggle

---

## Directory Structure (Proposed)

```
dashboard/                          # New directory in the repo
├── README.md                       # Project docs for this sub-project
├── svelte.config.js
├── vite.config.ts
├── tsconfig.json
├── package.json
├── tailwind.config.js
├── postcss.config.js
├── public/                         # Static assets
│   └── favicon.svg
├── src/
│   ├── app.html                    # SvelteKit entry point
│   ├── app.d.ts                    # TypeScript ambient types
│   ├── lib/
│   │   ├── api/
│   │   │   ├── espnClient.ts       # Fetch wrapper with ESPN API URL constants
│   │   │   ├── endpoints.ts        # Sport → league → endpoint mappings
│   │   │   └── sportsData.ts       # Derived types from ESPN responses
│   │   ├── charts/
│   │   │   ├── scoreboardChart.ts  # ECharts config for live scoreboard
│   │   │   ├── standingsChart.ts   # ECharts config for standings
│   │   │   └── statsChart.ts       # ECharts config for athlete stats
│   │   ├── stores/
│   │   │   ├── sportStore.ts       # Reactive state for selected sport/league
│   │   │   └── responseStore.ts    # API response caching/debouncing
│   │   └── utils/
│   │       └── formatDate.ts       # Date formatting helpers
│   └── routes/                     # SvelteKit page routes
│       ├── +layout.svelte          # Root layout with nav bar
│       ├── +page.svelte            # Landing / home page (dashboard overview)
│       ├── explorer/
│       │   └── +page.svelte        # Main API Explorer (Swagger-like interface)
│       ├── dashboard/
│       │   ├── +page.svelte        # Dashboard list/select
│       │   ├── scores/
│       │   │   └── +page.svelte    # Live Scoreboard visualization demo
│       │   ├── standings/
│       │   │   └── +page.svelte    # Standings visualization demo
│       │   └── stats/
│       │       └── +page.svelte    # Player Stats Explorer demo
│       └── news/
│           └── +page.svelte        # ESPN News Feed demo
```

---

## Task Breakdown

### Phase 1: Project Setup (Infrastructure)

#### Task 1: Scaffold SvelteKit project in `dashboard/`

**Objective:** Initialize the frontend project with all base dependencies.

**Files:** Create all files under `dashboard/`

**Steps:**
1. Run `npm create svelte@latest dashboard` with template=default, typescript, eslint, prettier
2. Install ECharts: `cd dashboard && npm install echarts`
3. Install DaisyUI + Tailwind: `npm install -D tailwindcss @tailwindcss/vite daisyui@4 postcss autoprefixer`
4. Verify dev server runs: `cd dashboard && npm run dev` — should serve at localhost:5173

**Expected:** Clean SvelteKit app with Tailwind + ECharts, hot reload works.

#### Task 2: Configure tailwind + daisyui

**Objective:** Set up design system tokens and component library.

**Files:**
- Modify: `dashboard/tailwind.config.js` (or create post-init)
- Create: `dashboard/src/app.css`
- Modify: `dashboard/src/app.html` — import app.css

**Steps:**
1. Configure tailwind with daisyui plugin, set primary/secondary color scheme (ESPN red `#D32F2F` as primary, dark background)
2. Add DaisyUI themes or define custom theme tokens
3. Verify: dev server compiles without errors, classes like `btn-primary`, `card`, `table` render

---

### Phase 2: Core API Layer (Backend-first)

#### Task 3: Create ESPN API client in `dashboard/src/lib/api/espnClient.ts`

**Objective:** Centralized fetch wrapper for all ESPN public endpoints with error handling.

**Files:**
- Create: `dashboard/src/lib/api/espnClient.ts`

**Key constants to define (from ESPN documentation):**
```typescript
const BASE_URLS = {
  siteV2: 'https://site.api.espn.com/apis/site/v2',
  coreV2: 'https://sports.core.api.espn.com/v2',
  coreV3: 'https://sports.core.api.espn.com/v3',
  webAPI: 'https://site.web.api.espn.com',
  nowAPI: 'https://now.core.api.espn.com/v1/sports/news',
  cdn: 'https://cdn.espn.com/core',
} as const;
```

**Steps:**
1. Write `fetchESPN(url: string, params?: Record<string, string>): Promise<unknown>` that constructs URL with query params, handles errors gracefully
2. Include a debounce utility for live endpoint polling (scoreboard refreshes every 30s)
3. Add ESPN-specific error types: NetworkError, RateLimitError, EmptyData

**Test it:** Hit `curl "https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard"` and verify the response shape before proceeding.

#### Task 4: Create sports data type mappings in `dashboard/src/lib/api/endpoints.ts`

**Objective:** Map the ESPN API's sport → league hierarchy into typed navigation for the UI.

**Files:**
- Create: `dashboard/src/lib/api/endpoints.ts`

**Data structure (derived from README.md sports coverage table):**
```typescript
export const SPORTS_LEAGUES: Record<string, Array<{ name: string; slug: string }>> = {
  'football': [{ name: 'NFL', slug: 'nfl' }, { name: 'College Football', slug: 'college-football' }, { name: 'CFL', slug: 'cfl' }],
  'basketball': [{ name: 'NBA', slug: 'nba' }, { name: 'WNBA', slug: 'wnba' }, { name: "NCAA Men's", slug: 'mens-college-basketball' }, { name: "NCAA Women's", slug: 'womens-college-basketball' }],
  'baseball': [{ name: 'MLB', slug: 'mlb' }],
  'hockey': [{ name: 'NHL', slug: 'nhl' }],
  // ... all sports from the README table
};

// Known endpoint patterns (from API Endpoint Patterns section)
export const ENDPOINT_PATHS = {
  scoreboard: 'scoreboard',
  teams: 'teams',
  standings: 'standings',
  news: '',
  // etc.
} as const;
```

**Steps:**
1. Extract sport-league mapping from the README.md's "Sports Coverage" table into this file
2. Define endpoint patterns for the Explorer to navigate to
3. Export typed interfaces for Sport, League, and Endpoint types

---

### Phase 3: The Live Explorer (Swagger-like Interface)

#### Task 5: Build Explorer page `dashboard/src/routes/explorer/+page.svelte`

**Objective:** Create an interactive API playground where users select sport → league → endpoint, adjust query params, view response.

**Layout (top to bottom):**
1. **Sport selector** — dropdown / card grid of all sports with icons/emojis from the README
2. **League selector** — filters based on sport selection
3. **Endpoint browser** — shows available endpoints for that league (scoreboard, teams, standings, etc.)
4. **Param editor** — dynamic input fields based on endpoint parameters (date, team id, limit, page)
5. **Response viewer** — two-pane: raw JSON with syntax highlighting + visual preview toggle where applicable

**Steps:**
1. Layout shell with responsive grid (selectors on left/bottom for mobile, sidebar for desktop)
2. Sport → League cascading dropdown
3. Endpoint selection that auto-generates the request URL using `espnClient.ts` + `endpoints.ts` constants
4. Param editor: render inputs based on documented parameters (dates, limit, page, etc.)
5. Response display area with JSON syntax highlighting (use a lightweight library or custom renderer)

**Important UX detail:** Include a "Try This" sidebar with suggested queries like:
- "NFL Scoreboard Today"
- "NBA Standings"  
- "MLB Leaderboard Hitters"
- "NHL Injury Report"

#### Task 6: Add visual preview toggle for Explorer responses

**Objective:** When an endpoint supports it, switch between raw JSON and a basic chart/table view.

**Files:**
- Create: `dashboard/src/lib/charts/scoreboardChart.ts`
- Create: `dashboard/src/lib/charts/standingsChart.ts`
- Modify: `dashboard/src/routes/explorer/+page.svelte`

**Steps:**
1. For scoreboard responses: render a horizontal bar chart of current scores by team
2. For standings responses: render a data table with progress bars for win percentage
3. Connect the toggle UI in the Explorer's response viewer to switch between raw/visual

---

### Phase 4: Visualization Dashboard Examples

#### Task 7: Build Live Scoreboard dashboard `dashboard/src/routes/dashboard/scores/+page.svelte`

**Objective:** A beautiful real-time scoreboard view — ESPN's best feature made into a demo.

**Features:**
- List of games with team logos (from ESPN CDN), scores, game status
- Auto-refresh every 30 seconds via polling
- Filter by sport and league
- Timezone-aware date display
- Team logo URLs from `https://a.espncdn.com/i/teamlogos/{sport}/500/{abbrev}.png`

**Steps:**
1. Poll the scoreboard endpoint on mount, refresh interval with cleanup on unmount
2. Render each game as a card: team logos + names + scores + game clock/status
3. Use ECharts for a "momentum" visualization: show scoring timeline if play-by-play data is available
4. Style with daisyui cards, ESPN-red accent colors

#### Task 8: Build Standings dashboard `dashboard/src/routes/dashboard/standings/+page.svelte`

**Objective:** League standings rendered as interactive tables and charts.

**Features:**
- Conference/division breakdown (NFL, NBA, NHL, MLB have conferences)
- Win-loss records with visual progress bars
- Playoff spot indicator
- Sortable columns
- Comparison mode: pick two teams to compare head-to-head stats

**Steps:**
1. Fetch standings endpoint, parse conference → division → team hierarchy
2. Render as grouped tables per conference/division
3. Add an ECharts radar chart for comparing 2 selected teams' season stats
4. Color-code playoff contenders vs non-contenders

#### Task 9: Build Player Stats Explorer `dashboard/src/routes/dashboard/stats/+page.svelte`

**Objective:** Athlete statistical data visualization — pick a league, stat category, and see top players.

**Features:**
- Select league (NFL/NBA/MLB/NHL)
- Select stat category (passing yards, touchdowns, points, rebounds, etc.)
- Top 20 leaders as a horizontal bar chart
- Click any player to see their full season stats breakdown
- Compare mode: select 2+ players and overlay their performance on a radar chart

**Steps:**
1. Use the `leaders` or `statistics/byathlete` endpoint for stat leaders
2. ECharts horizontal bar chart for the leaderboard
3. Individual player view with multi-metric breakdown (use different chart types per sport: radar for NBA, grouped bars for NFL)
4. ESPN CDN athlete headshots for player avatars

#### Task 10: Build News Feed page `dashboard/src/routes/news/+page.svelte`

**Objective:** Real-time ESPN news feed — latest articles across sports or filtered by sport.

**Features:**
- Sport filter tabs (or "all" to aggregate)
- Article cards with headline, timestamp, sport tag
- Pagination / infinite scroll feel
- Click to read full article (opens ESPN.com in new tab)

**Steps:**
1. Use the `/v1/sports/news` endpoint from now.core.api.espn.com
2. Render as card grid: image thumbnail (if available), headline, date, sport badge
3. Filter bar at top for sport selection
4. Responsive: 1 column mobile → 2-3 columns desktop

---

### Phase 5: Integration & Polish

#### Task 11: Update espn_service Docker compose to serve dashboard

**Objective:** Make the dashboard accessible via `docker-compose up` alongside the existing Django service.

**Files:**
- Modify: root `docker-compose.yml` — add dashboard service (Nginx serving static SvelteKit output)
- Create: root `.dockerignore` if not present
- Create: `dashboard/Dockerfile` (multi-stage: build with Node, serve with Nginx)

**Steps:**
1. Dockerfile: npm install → svelte-kit sync → svelte-kit build → copy .output to nginx html dir
2. docker-compose.yml: dashboard service on port 8080, espn_service backend proxy config
3. Verify both services start and dashboard can reach the Django API

#### Task 12: Add root README.md section for the Dashboard

**Objective:** Document how users can run and interact with the dashboard.

**Content:**
- Overview of what the dashboard does
- Quick start guide (`docker-compose up` → localhost:8080)
- Links to each demo page (Explorer, Scores, Standings, Stats, News)
- List of supported sports/leagues (reference the README's coverage table)
- Note that data is fetched live from ESPN's public API — no local caching

---

## Verification Steps

After all tasks complete:
1. `docker-compose up --build` runs without errors
2. Visit localhost:8080 — dashboard loads with nav bar
3. Navigate to Explorer → select NFL → Scoreboard → see live response + chart toggle
4. Navigate to Scores dashboard → see current games (if any) or past results
5. Navigate to Standings → see team records by conference/division
6. Navigate to Stats → filter a sport and stat category → see leaderboard chart
7. Navigate to News → see latest ESPN articles
8. All ESPN CDN images (team logos, athlete headshots) load correctly
9. Responsive layout: works on mobile (320px), tablet (768px), desktop (1440px)

---

## Open Questions / Decisions Needed from Maintainer

1. **Data freshness strategy:** Should the dashboard cache any ESPN responses, or always hit the live API? (Decision: live-only for v1 — simpler, no stale data risk)
2. **CORS from browser to ESPN APIs:** ESPN's public endpoints may block cross-origin requests from `localhost` or custom domains. If so, we need the espn_service to act as a reverse proxy. **Action needed during Task 3: test CORS headers.** If blocked, add an espn_service endpoint like `/api/v1/proxy/{sport}/{path}` that forwards requests back to ESPN.
3. **Deployment target:** Where will this be hosted? (GitHub Pages = static export only; Vercel/Netlify = same; custom server = docker compose)
4. **Brand alignment:** Should the dashboard use ESPN's red color scheme, or a neutral palette to avoid brand confusion?
5. **Should we include betting odds visualizations?** The espn_service already supports odds endpoints. This is out of scope for v1 but worth flagging.

---

## Timeline Estimate

| Phase | Tasks | Estimated Effort |
|-------|-------|-----------------|
| 1. Setup | 2 tasks | 30 min |
| 2. API Layer | 2 tasks | 45 min |
| 3. Explorer UI | 2 tasks | 1.5 hours |
| 4. Dashboard Demos | 4 tasks | 3 hours |
| 5. Integration | 2 tasks | 30 min |
| **Total** | **12 tasks** | **~6-7 hours** |

This is scoped as a proof-of-concept/demo site, not a production application. Each dashboard demo shows what's possible with the ESPN API data and encourages visitors to use this repo's reference code for their own projects.
