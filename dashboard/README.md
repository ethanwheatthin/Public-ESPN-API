/**
 * ESPN Data Dashboard — a demo site for exploring sports data from ESPN's public API.
 * See: https://github.com/ethanwheatthin/Public-ESPN-API
 */

# 🏈 ESPN Data Dashboard

An interactive demo that lets you explore **sports data from ESPN's public API** through both an
API playground and curated visualization examples.

---

## Quick Start

```bash
docker-compose up --build
```

Then visit `http://localhost:8080` in your browser.

### Development mode

```bash
cd dashboard
npm install
npm run dev   # runs at http://localhost:5173
```

---

## What's Inside

| Page | Description |
|------|-------------|
| **Home** | Dashboard overview and links to all demos |
| **Live Explorer** | Swagger-like interface — pick sport, league, endpoint; tweak params; see raw JSON or visual preview |
| **Scores** | Real-time scoreboard with team logos, scores, period-by-period breakdown |
| **Standings** | Conference/division standings with visual progress bars and team comparison |
| **Stats** | Player stats explorer — leaderboard charts, multi-athlete radar comparisons |
| **News** | Live ESPN news feed filtered by sport |

### Supported Sports & Leagues

The dashboard pulls live data from ESPN for:

- 🏈 **Football** — NFL, College Football, CFL, XFL
- 🏀 **Basketball** — NBA, WNBA, NCAA Men's/Women's
- ⚾ **Baseball** — MLB
- 🏒 **Hockey** — NHL
- ⚽ **Soccer** — Premier League, La Liga, Serie A, Bundesliga, Ligue 1, MLS, Champions League, and more (220+ leagues)
- 🎾 **Tennis** — ATP, WTA
- ⛳ **Golf** — PGA TOUR, LPGA, DP World Tour
- 🏎️ **Racing** — F1, IndyCar, NASCAR
- And several others (rugby, lacrosse, cricket, volleyball, etc.)

See the [main repo README](README.md) for the complete sport/league coverage table.

---

## Architecture

```
dashboard/          ← SvelteKit SPA (static export)
  public/           Static assets (logos, favicons)
  src/
    lib/api/        ESPN client + endpoint mappings
    lib/charts/     ECharts configurations
    lib/stores/     Reactive state stores
    routes/         Pages and components
```

The frontend fetches data **directly from ESPN's public APIs** — no backend proxy needed
(`Access-Control-Allow-Origin: *` is already set on all ESPN endpoints).

---

## Known Limitations

- No user authentication
- No local caching — all data is live-pulled from ESPN
- Fantasy sports data not included
- Not affiliated with or endorsed by ESPN

---

## Development

See [DASHBOARD_PLAN.md](DASHBOARD_PLAN.md) for the implementation plan.

### Adding new visualizations

1. Add your chart config in `src/lib/charts/`
2. Create a new page under `src/routes/dashboard/`
3. Import the chart and ESPN client, render with `<script context="module">` or component-level setup

---

*Built as a proof-of-concept for the [Public-ESPN-API](https://github.com/ethanwheatthin/Public-ESPN-API) project.*
