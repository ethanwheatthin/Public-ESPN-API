<script lang="ts">
	import { onMount } from 'svelte';
	import { ESPN } from '$lib/api/endpoints';
	import { fetchESPN } from '$lib/api/espnClient';
	import { parseScoreboard, type GameView } from '$lib/api/sportsData';
	import ScoreCard from '$lib/components/ScoreCard.svelte';

	// Show a few games from whichever major league has the most action right now.
	const LEAGUES = [
		['basketball', 'nba'],
		['football', 'nfl'],
		['hockey', 'nhl'],
		['baseball', 'mlb']
	];

	let games = $state<GameView[]>([]);

	onMount(() => {
		const ctrl = new AbortController();
		Promise.all(
			LEAGUES.map(([s, l]) =>
				fetchESPN(`${ESPN.SITE_V2}/sports/${s}/${l}/scoreboard`, { signal: ctrl.signal })
					.then((r) => (r.ok ? parseScoreboard(r.data) : []))
					.catch(() => [])
			)
		).then((lists) => {
			const order = { in: 0, pre: 1, post: 2 };
			const seen = new Set<string>();
			games = lists
				.flat()
				.filter((g) => !seen.has(g.id) && !!seen.add(g.id))
				.sort((a, b) => order[a.state] - order[b.state] || a.date.localeCompare(b.date))
				.slice(0, 3);
		});
		return () => ctrl.abort();
	});

	const features = [
		{ path: '/explorer', title: 'Explorer', desc: 'Pick a sport, league and endpoint. Edit params and see the raw JSON or a rendered preview.', icon: 'M8 7l-5 5 5 5M16 7l5 5-5 5' },
		{ path: '/dashboard/scores', title: 'Scores', desc: 'Live games with period scores, refreshed every 30 seconds.', icon: 'M3 5h18v14H3zM12 5v14' },
		{ path: '/dashboard/standings', title: 'Standings', desc: 'Conference and division tables you can sort and compare.', icon: 'M4 6h16M4 12h16M4 18h10' },
		{ path: '/dashboard/stats', title: 'Player stats', desc: 'League leaders by any stat, with side-by-side player comparison.', icon: 'M5 20V10M12 20V4M19 20v-7' },
		{ path: '/news', title: 'News', desc: 'The latest ESPN headlines, across sports or by league.', icon: 'M5 4h11l3 3v13H5zM8 10h8M8 14h8M8 18h5' }
	];
</script>

<div class="max-w-[1200px] mx-auto px-6 md:px-8">
	<section class="pt-20 md:pt-24 pb-16 grid gap-12 lg:gap-16 lg:grid-cols-2 items-center">
		<div>
			<p class="text-[13px] text-accent font-medium mb-5">Open documentation · 17 sports · 360 leagues</p>
			<h1 class="text-5xl md:text-6xl leading-[1.05]">Sports data, one request away.</h1>
			<p class="mt-6 text-lg text-muted max-w-[480px]">
				Explore ESPN's public endpoints live in your browser. Scores, standings, player stats and news, with the exact URL behind every view.
			</p>
			<div class="flex flex-wrap gap-3 mt-9">
				<a href="/explorer" class="btn-ink btn-md! px-5">Try the Explorer</a>
				<a href="/dashboard/scores" class="btn-line btn-md! px-5">See live scores</a>
			</div>
		</div>

		<div class="panel overflow-hidden shadow-[0_1px_2px_rgb(26_25_21/0.04),0_8px_24px_rgb(26_25_21/0.05)]">
			<div class="flex items-center gap-2.5 px-4 py-3 border-b border-line-soft font-mono text-[12.5px]">
				<span class="text-accent font-medium">GET</span>
				<span class="text-muted truncate">site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard</span>
			</div>
			<pre class="m-0 px-5 py-4 font-mono text-[12.5px] leading-[1.7] bg-code overflow-auto">{`{
  "events": [{
    "shortName": "BOS @ GSW",
    "status": { "state": "in", "detail": "Q3 4:12" },
    "competitors": [
      { "team": "GSW", "score": 88 },
      { "team": "BOS", "score": 84 }
    ]
  }]
}`}</pre>
			<div class="flex justify-between px-4 py-2.5 border-t border-line-soft text-xs text-muted">
				<span>Example response</span><span>No key required</span>
			</div>
		</div>
	</section>

	{#if games.length}
		<section class="pb-16">
			<div class="flex items-baseline justify-between mb-5">
				<h2 class="display text-3xl">Right now</h2>
				<a href="/dashboard/scores" class="text-sm text-accent font-medium">All scores →</a>
			</div>
			<div class="grid gap-4 md:grid-cols-3">
				{#each games as g (g.id)}<ScoreCard game={g} compact />{/each}
			</div>
		</section>
	{/if}

	<section class="border-t border-line pt-14 pb-24 grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
		{#each features as f}
			<a href={f.path} class="group block">
				<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1E5E46" stroke-width="1.6" aria-hidden="true"><path d={f.icon} /></svg>
				<h3 class="mt-3.5 mb-1.5 font-semibold group-hover:text-accent">{f.title}</h3>
				<p class="text-sm text-muted">{f.desc}</p>
			</a>
		{/each}
	</section>
</div>
