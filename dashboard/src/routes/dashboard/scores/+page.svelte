<script lang="ts">
	import { ESPN, leagueName } from '$lib/api/endpoints';
	import { fetchESPN, inputToESPNDate, poll, toESPNDate } from '$lib/api/espnClient';
	import { parseScoreboard, type GameView } from '$lib/api/sportsData';
	import { momentumChart, scoreboardBars, scoreboardBarsHeight } from '$lib/charts/scoreboardChart';
	import Chart from '$lib/components/Chart.svelte';
	import LeaguePicker from '$lib/components/LeaguePicker.svelte';
	import ScoreCard from '$lib/components/ScoreCard.svelte';
	import StateBox from '$lib/components/StateBox.svelte';

	const REFRESH_MS = 30_000;
	const SPORTS = ['football', 'basketball', 'baseball', 'hockey', 'soccer'];
	const PERIOD: Record<string, string> = { football: 'Q', basketball: 'Q', hockey: 'P', baseball: 'Inn ', soccer: 'H' };

	const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	const localToday = () => fmt(new Date());

	let sport = $state('football');
	let league = $state('nfl');
	let date = $state(localToday());
	let filter = $state<'all' | 'in' | 'post' | 'pre'>('all');

	let games = $state<GameView[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let updatedAt = $state<Date | null>(null);
	let selectedId = $state<string | null>(null);
	let reloadKey = $state(0);

	const isToday = $derived(inputToESPNDate(date) === toESPNDate());
	const counts = $derived({
		all: games.length,
		in: games.filter((g) => g.state === 'in').length,
		post: games.filter((g) => g.state === 'post').length,
		pre: games.filter((g) => g.state === 'pre').length
	});
	const shown = $derived(filter === 'all' ? games : games.filter((g) => g.state === filter));
	const selected = $derived(games.find((g) => g.id === selectedId));

	async function load(sp: string, lg: string, d: string, signal: AbortSignal) {
		const r = await fetchESPN(`${ESPN.SITE_V2}/sports/${sp}/${lg}/scoreboard`, { params: { dates: inputToESPNDate(d), limit: 200 }, signal });
		if (signal.aborted) return;
		if (r.ok) {
			games = parseScoreboard(r.data).sort((a, b) => {
				const order = { in: 0, pre: 1, post: 2 };
				return order[a.state] - order[b.state] || a.date.localeCompare(b.date);
			});
			error = null;
			updatedAt = new Date();
			if (selectedId && !games.some((g) => g.id === selectedId)) selectedId = null;
		} else {
			error = r.error;
		}
		loading = false;
	}

	// Reload (and poll when looking at today) whenever sport/league/date changes.
	$effect(() => {
		const sp = sport,
			lg = league,
			d = date;
		void reloadKey;
		if (!lg) return;
		const ctrl = new AbortController();
		loading = true;
		games = [];
		selectedId = null;
		const task = () => load(sp, lg, d, ctrl.signal).catch(() => {});
		const stop = inputToESPNDate(d) === toESPNDate() ? poll(task, REFRESH_MS) : (task(), () => {});
		return () => {
			ctrl.abort();
			stop();
		};
	});

	function shiftDay(n: number) {
		const d = new Date(date + 'T12:00:00');
		d.setDate(d.getDate() + n);
		date = fmt(d);
	}
</script>

<svelte:head><title>Live Scores · ESPN Data Dashboard</title></svelte:head>

<div class="container mx-auto px-4 py-6 max-w-7xl">
	<div class="flex flex-wrap items-end justify-between gap-4 mb-5">
		<div>
			<h1 class="text-3xl font-bold text-white">🏟️ Live Scoreboard</h1>
			<p class="text-gray-400 text-sm">
				{leagueName(league)} ·
				{#if isToday}auto-refresh every {REFRESH_MS / 1000}s{:else}historical date{/if}
				{#if updatedAt}· updated {updatedAt.toLocaleTimeString()}{/if}
			</p>
		</div>
		<div class="flex items-center gap-2">
			<button class="btn btn-sm btn-ghost" onclick={() => shiftDay(-1)} aria-label="Previous day">‹</button>
			<input type="date" class="field w-auto!" bind:value={date} aria-label="Date" />
			<button class="btn btn-sm btn-ghost" onclick={() => shiftDay(1)} aria-label="Next day">›</button>
			{#if !isToday}<button class="btn btn-sm btn-outline" onclick={() => (date = localToday())}>Today</button>{/if}
		</div>
	</div>

	<div class="mb-4"><LeaguePicker bind:sport bind:league sports={SPORTS} /></div>

	<div class="flex gap-2 mb-5">
		{#each [['all', 'All'], ['in', 'Live'], ['post', 'Final'], ['pre', 'Upcoming']] as [k, label]}
			<button class="chip text-xs! {filter === k ? 'chip-active' : ''}" onclick={() => (filter = k as typeof filter)}>
				{label} <span class="opacity-60">{counts[k as keyof typeof counts]}</span>
			</button>
		{/each}
	</div>

	<StateBox
		loading={loading && !games.length}
		{error}
		empty={!loading && !error && !shown.length}
		emptyText={games.length ? 'No games match this filter.' : 'No games on this date. Try another day.'}
		onretry={() => reloadKey++}
	/>

	{#if shown.length}
		<div class="grid grid-cols-1 xl:grid-cols-[1fr_420px] gap-6">
			<div class="grid grid-cols-1 md:grid-cols-2 gap-4 content-start">
				{#each shown as g (g.id)}
					<ScoreCard game={g} selected={g.id === selectedId} onselect={(x) => (selectedId = x.id === selectedId ? null : x.id)} />
				{/each}
			</div>

			<aside class="flex flex-col gap-4 xl:sticky xl:top-20 self-start w-full">
				<div class="panel p-4">
					<h2 class="font-semibold mb-1">Momentum</h2>
					{#if selected && (selected.home.linescores.length || selected.away.linescores.length)}
						<p class="text-xs text-gray-500 mb-2">{selected.shortName} · cumulative score by period</p>
						<Chart option={momentumChart(selected, PERIOD[sport] ?? 'P')} height={260} />
						{#if selected.link}
							<a href={selected.link} target="_blank" rel="noopener" class="text-xs text-espn-red hover:underline">Game page on ESPN ↗</a>
						{/if}
					{:else if selected}
						<p class="text-sm text-gray-500 py-6 text-center">No period scores yet for {selected.shortName}.</p>
					{:else}
						<p class="text-sm text-gray-500 py-6 text-center">Click a game to see its scoring timeline.</p>
					{/if}
				</div>

				{#if games.some((g) => g.state !== 'pre')}
					<div class="panel p-4">
						<h2 class="font-semibold mb-2">Scores at a glance</h2>
						<Chart option={scoreboardBars(games)} height={scoreboardBarsHeight(games)} />
					</div>
				{/if}
			</aside>
		</div>
	{/if}
</div>
