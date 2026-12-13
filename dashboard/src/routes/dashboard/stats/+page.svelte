<script lang="ts">
	import { CDN_ASSETS, ESPN } from '$lib/api/endpoints';
	import { fetchESPN } from '$lib/api/espnClient';
	import { parseByAthlete, type AthleteStats, type LeaderBoard } from '$lib/api/sportsData';
	import { athleteBreakdown, athleteRadar, leaderBars } from '$lib/charts/statsChart';
	import { PALETTE } from '$lib/charts/echarts';
	import Chart from '$lib/components/Chart.svelte';
	import StateBox from '$lib/components/StateBox.svelte';
	import TeamLogo from '$lib/components/TeamLogo.svelte';

	interface LeagueCfg {
		label: string;
		sport: string;
		slug: string;
		/** `category` query values ESPN accepts for this league ('' = default). */
		groups: { value: string; label: string }[];
		chart: 'radar' | 'bars';
		/** Stat names (no category) to default to, first match wins. */
		prefer: string[];
	}

	const LEAGUES: LeagueCfg[] = [
		{ label: 'NBA', sport: 'basketball', slug: 'nba', groups: [{ value: '', label: 'All' }], chart: 'radar', prefer: ['avgPoints', 'points'] },
		{ label: 'WNBA', sport: 'basketball', slug: 'wnba', groups: [{ value: '', label: 'All' }], chart: 'radar', prefer: ['avgPoints', 'points'] },
		{ label: 'NFL', sport: 'football', slug: 'nfl', groups: [{ value: '', label: 'All' }], chart: 'bars', prefer: ['passingYards', 'rushingYards', 'receivingYards'] },
		{ label: 'MLB', sport: 'baseball', slug: 'mlb', groups: [{ value: 'batting', label: 'Batting' }, { value: 'pitching', label: 'Pitching' }], chart: 'bars', prefer: ['homeRuns', 'strikeouts', 'avg'] },
		{ label: 'NHL', sport: 'hockey', slug: 'nhl', groups: [{ value: '', label: 'All' }], chart: 'bars', prefer: ['points', 'goals'] }
	];
	const MAX_COMPARE = 4;

	let leagueIdx = $state(0);
	let group = $state('');
	let season = $state('');
	let statKey = $state('');
	let sortKey = $state(''); // sent to ESPN; set when user picks a stat
	let top = $state(20);

	let board = $state<LeaderBoard>({ stats: [], athletes: [] });
	let loading = $state(true);
	let error = $state<string | null>(null);
	let focusId = $state<string | null>(null);
	let compare = $state<string[]>([]);
	let reloadKey = $state(0);

	const cfg = $derived(LEAGUES[leagueIdx]);
	const defaultStat = $derived(cfg.prefer.map((n) => board.stats.find((s) => s.name === n)).find(Boolean));
	const stat = $derived(board.stats.find((s) => s.key === statKey) ?? defaultStat ?? board.stats[0]);
	const categories = $derived([...new Set(board.stats.map((s) => s.category))]);
	const ranked = $derived(
		stat ? board.athletes.filter((a) => a.stats[stat.key]?.value != null).sort((a, b) => b.stats[stat.key].value! - a.stats[stat.key].value!) : []
	);
	const focus = $derived(board.athletes.find((a) => a.id === focusId));
	const compareList = $derived(compare.map((id) => board.athletes.find((a) => a.id === id)).filter((a): a is AthleteStats => !!a));
	const statsInCategory = $derived(stat ? board.stats.filter((s) => s.category === stat.category) : []);
	const radarStats = $derived(statsInCategory.slice(0, 8));

	function pickLeague(i: number) {
		leagueIdx = i;
		group = LEAGUES[i].groups[0].value;
		statKey = '';
		sortKey = '';
		focusId = null;
		compare = [];
	}

	function pickStat(key: string) {
		statKey = key;
		sortKey = `${key}:desc`;
	}

	$effect(() => {
		const c = cfg,
			g = group,
			yr = season,
			sort = sortKey;
		void reloadKey;
		const ctrl = new AbortController();
		loading = true;
		error = null;
		fetchESPN(`${ESPN.WEB_API}/apis/common/v3/sports/${c.sport}/${c.slug}/statistics/byathlete`, {
			params: { category: g, season: yr, sort, limit: 100 },
			signal: ctrl.signal
		})
			.then((r) => {
				if (ctrl.signal.aborted) return;
				if (r.ok) board = parseByAthlete(r.data);
				else {
					board = { stats: [], athletes: [] };
					error = r.error;
				}
				loading = false;
			})
			.catch(() => {});
		return () => ctrl.abort();
	});

	function toggleCompare(id: string) {
		compare = compare.includes(id) ? compare.filter((x) => x !== id) : [...compare, id].slice(-MAX_COMPARE);
	}

	const headshot = (a: AthleteStats) => a.headshot ?? CDN_ASSETS.headshot(cfg.slug, a.id);
</script>

<svelte:head><title>Player Stats · ESPN Data Dashboard</title></svelte:head>

<div class="container mx-auto px-4 py-6 max-w-7xl">
	<div class="mb-5">
		<h1 class="text-3xl font-bold text-white">📊 Player Stats Explorer</h1>
		<p class="text-gray-400 text-sm">Pick a league and stat. Click a player for their breakdown; tick up to {MAX_COMPARE} to compare.</p>
	</div>

	<div class="flex flex-wrap gap-2 mb-4">
		{#each LEAGUES as l, i}
			<button class="chip {leagueIdx === i ? 'chip-active' : ''}" onclick={() => pickLeague(i)}>{l.label}</button>
		{/each}
	</div>

	<div class="flex flex-wrap gap-2 items-center mb-5">
		{#if cfg.groups.length > 1}
			<select class="select select-sm bg-espn-dark/80 border-gray-700 w-auto" bind:value={group} onchange={() => ((statKey = ''), (sortKey = ''))} aria-label="Stat group">
				{#each cfg.groups as g}<option value={g.value}>{g.label}</option>{/each}
			</select>
		{/if}
		<select class="select select-sm bg-espn-dark/80 border-gray-700 w-auto max-w-xs" value={stat?.key ?? ''} onchange={(e) => pickStat(e.currentTarget.value)} aria-label="Stat">
			{#each categories as cat}
				<optgroup label={cat}>
					{#each board.stats.filter((s) => s.category === cat) as s}<option value={s.key}>{s.displayName}</option>{/each}
				</optgroup>
			{/each}
		</select>
		<input class="field w-28!" type="number" placeholder="Season" bind:value={season} aria-label="Season" />
		<select class="select select-sm bg-espn-dark/80 border-gray-700 w-auto" bind:value={top} aria-label="Top N">
			{#each [10, 20, 30] as n}<option value={n}>Top {n}</option>{/each}
		</select>
	</div>

	<StateBox loading={loading && !board.athletes.length} {error} empty={!loading && !error && !ranked.length} emptyText="No stats returned for this league/season." onretry={() => reloadKey++} />

	{#if stat && ranked.length}
		<div class="grid grid-cols-1 xl:grid-cols-[1fr_420px] gap-6 {loading ? 'opacity-50' : ''}">
			<div class="flex flex-col gap-6 min-w-0">
				<div class="panel p-4">
					<h2 class="font-semibold mb-2">{stat.displayName} leaders</h2>
					<Chart option={leaderBars(ranked, stat, top)} height={Math.min(top, ranked.length) * 26 + 40} />
				</div>

				<div class="panel overflow-x-auto">
					<table class="table table-sm">
						<thead>
							<tr class="text-gray-500">
								<th class="w-8">Cmp</th>
								<th>#</th>
								<th>Player</th>
								{#each statsInCategory.slice(0, 6) as s}
									<th class="text-right cursor-pointer hover:text-espn-red {s.key === stat.key ? 'text-espn-red' : ''}" onclick={() => pickStat(s.key)} title={s.displayName}>{s.label}</th>
								{/each}
							</tr>
						</thead>
						<tbody>
							{#each ranked.slice(0, 50) as a, i (a.id)}
								<tr class="hover:bg-white/5 cursor-pointer {focusId === a.id ? 'bg-espn-red/10' : ''}" onclick={() => (focusId = a.id)}>
									<td onclick={(e) => e.stopPropagation()}>
										<input type="checkbox" class="checkbox checkbox-xs" checked={compare.includes(a.id)} onchange={() => toggleCompare(a.id)} aria-label="Compare {a.name}" />
									</td>
									<td class="text-gray-500 tabular-nums">{i + 1}</td>
									<td>
										<div class="flex items-center gap-2">
											<TeamLogo src={headshot(a)} alt={a.name} size={28} />
											<div>
												<p class="whitespace-nowrap">{a.name}</p>
												<p class="text-xs text-gray-500">{a.team} {a.position}</p>
											</div>
										</div>
									</td>
									{#each statsInCategory.slice(0, 6) as s}
										<td class="text-right tabular-nums {s.key === stat.key ? 'text-white font-semibold' : 'text-gray-400'}">{a.stats[s.key]?.display ?? ''}</td>
									{/each}
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</div>

			<aside class="flex flex-col gap-4 xl:sticky xl:top-20 self-start w-full">
				<div class="panel p-4">
					{#if focus}
						<div class="flex items-center gap-3 mb-3">
							<TeamLogo src={headshot(focus)} alt={focus.name} size={64} />
							<div>
								<h2 class="text-lg font-semibold">{focus.name}</h2>
								<p class="text-sm text-gray-500">{focus.team} · {focus.position}</p>
							</div>
						</div>
						{#if cfg.chart === 'radar' && radarStats.length >= 3}
							<Chart option={athleteRadar([focus], board.athletes, radarStats)} height={280} />
						{:else}
							<Chart option={athleteBreakdown(focus, statsInCategory)} height={260} />
						{/if}
						<div class="grid grid-cols-3 gap-2 mt-3">
							{#each statsInCategory as s}
								{#if focus.stats[s.key]}
									<div class="bg-black/20 rounded p-2 text-center">
										<p class="text-xs text-gray-500" title={s.displayName}>{s.label}</p>
										<p class="font-semibold tabular-nums">{focus.stats[s.key].display}</p>
									</div>
								{/if}
							{/each}
						</div>
					{:else}
						<p class="text-sm text-gray-500 py-8 text-center">Click a player in the table for a full breakdown.</p>
					{/if}
				</div>

				{#if compareList.length >= 2}
					<div class="panel p-4">
						<div class="flex items-center justify-between mb-2">
							<h2 class="font-semibold">Compare ({stat.category})</h2>
							<button class="btn btn-xs btn-ghost" onclick={() => (compare = [])}>Clear</button>
						</div>
						<Chart option={athleteRadar(compareList, board.athletes, radarStats)} height={320} />
						<p class="text-xs text-gray-500 mt-1">Each axis is scaled to the leaderboard maximum.</p>
					</div>
				{:else if compareList.length === 1}
					<div class="panel p-4 text-sm text-gray-500 text-center">
						<span style="color:{PALETTE[0]}">{compareList[0].name}</span> selected — tick one more to compare.
					</div>
				{/if}
			</aside>
		</div>
	{/if}
</div>
