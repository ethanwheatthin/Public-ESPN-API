<script lang="ts">
	import { ESPN, leagueName } from '$lib/api/endpoints';
	import { fetchESPN } from '$lib/api/espnClient';
	import { parseStandings, STANDING_COLUMNS, type StandingRow, type StandingsGroup } from '$lib/api/sportsData';
	import { teamRadar, winPctBars } from '$lib/charts/standingsChart';
	import { PALETTE } from '$lib/charts/echarts';
	import Chart from '$lib/components/Chart.svelte';
	import LeaguePicker from '$lib/components/LeaguePicker.svelte';
	import StandingsTable from '$lib/components/StandingsTable.svelte';
	import StateBox from '$lib/components/StateBox.svelte';
	import TeamLogo from '$lib/components/TeamLogo.svelte';

	const SPORTS = ['football', 'basketball', 'baseball', 'hockey', 'soccer'];
	/** Playoff spots per conference, used only when ESPN sends no clinch notes. */
	const PLAYOFF_SPOTS: Record<string, number> = { nfl: 7, nba: 6, nhl: 8, mlb: 6 };
	const RADAR_KEYS = ['wins', 'winPercent', 'points', 'pointsFor', 'pointsAgainst', 'pointDifferential', 'differential', 'gamesPlayed'];
	const MAX_COMPARE = 3;

	let sport = $state('basketball');
	let league = $state('nba');
	let season = $state('');
	let level = $state('2');
	let view = $state<'table' | 'chart'>('table');

	let groups = $state<StandingsGroup[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let seasonName = $state('');
	let compare = $state<string[]>([]);
	let reloadKey = $state(0);

	const allRows = $derived(groups.flatMap((g) => g.rows));
	const compareRows = $derived(compare.map((id) => allRows.find((r) => r.teamId === id)).filter((r): r is StandingRow => !!r));
	const compareKeys = $derived(STANDING_COLUMNS.filter((k) => compareRows.every((r) => r.stats[k])));
	const playoffSpots = $derived(level === '2' ? (PLAYOFF_SPOTS[league] ?? 0) : 0);

	$effect(() => {
		const sp = sport,
			lg = league,
			yr = season,
			lv = level;
		void reloadKey;
		if (!lg) return;
		const ctrl = new AbortController();
		loading = true;
		error = null;
		fetchESPN<Record<string, unknown>>(`${ESPN.APIS_V2}/sports/${sp}/${lg}/standings`, { params: { season: yr, level: lv }, signal: ctrl.signal })
			.then((r) => {
				if (ctrl.signal.aborted) return;
				if (r.ok) {
					groups = parseStandings(r.data);
					const s = r.data.season as { displayName?: string } | undefined;
					seasonName = s?.displayName ?? '';
					compare = compare.filter((id) => groups.some((g) => g.rows.some((x) => x.teamId === id)));
				} else {
					groups = [];
					error = r.error;
				}
				loading = false;
			})
			.catch(() => {});
		return () => ctrl.abort();
	});

	function toggle(row: StandingRow) {
		if (compare.includes(row.teamId)) compare = compare.filter((id) => id !== row.teamId);
		else compare = [...compare, row.teamId].slice(-MAX_COMPARE);
	}
</script>

<svelte:head><title>Standings · ESPN Data Dashboard</title></svelte:head>

<div class="container mx-auto px-4 py-6 max-w-7xl">
	<div class="flex flex-wrap items-end justify-between gap-4 mb-5">
		<div>
			<h1 class="text-3xl font-bold text-white">🏆 Standings</h1>
			<p class="text-gray-400 text-sm">{leagueName(league)} {seasonName && `· ${seasonName}`} · click teams to compare (up to {MAX_COMPARE})</p>
		</div>
		<div class="flex flex-wrap gap-2 items-center">
			<select class="select select-sm bg-espn-dark/80 border-gray-700 w-auto" bind:value={level} aria-label="Grouping">
				<option value="1">League</option>
				<option value="2">Conference</option>
				<option value="3">Division</option>
			</select>
			<input class="field w-28!" type="number" placeholder="Season" bind:value={season} aria-label="Season" />
			<div class="join">
				<button class="btn btn-sm join-item {view === 'table' ? 'btn-primary bg-espn-red' : ''}" onclick={() => (view = 'table')}>Table</button>
				<button class="btn btn-sm join-item {view === 'chart' ? 'btn-primary bg-espn-red' : ''}" onclick={() => (view = 'chart')}>Chart</button>
			</div>
		</div>
	</div>

	<div class="mb-5"><LeaguePicker bind:sport bind:league sports={SPORTS} /></div>

	{#if compareRows.length}
		<div class="panel p-4 mb-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
			<div>
				<div class="flex items-center justify-between mb-2">
					<h2 class="font-semibold">Head-to-head</h2>
					<button class="btn btn-xs btn-ghost" onclick={() => (compare = [])}>Clear</button>
				</div>
				{#if compareRows.length >= 2}
					<Chart option={teamRadar(compareRows, allRows, RADAR_KEYS)} height={300} />
				{:else}
					<p class="text-sm text-gray-500 py-10 text-center">Pick one more team to draw the radar.</p>
				{/if}
			</div>
			<div class="overflow-x-auto">
				<table class="table table-sm">
					<thead>
						<tr class="text-gray-500">
							<th>Stat</th>
							{#each compareRows as r, i}
								<th class="text-right">
									<span class="inline-flex items-center gap-1" style="color:{PALETTE[i]}"><TeamLogo src={r.logo} alt={r.abbrev} size={16} />{r.abbrev || r.name}</span>
								</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						{#each compareKeys as k}
							<tr>
								<td class="text-gray-400">{compareRows[0].stats[k].label}</td>
								{#each compareRows as r}<td class="text-right tabular-nums">{r.stats[k].display}</td>{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{/if}

	<StateBox loading={loading && !groups.length} {error} empty={!loading && !error && !groups.length} emptyText="No standings for this league/season." onretry={() => reloadKey++} />

	<div class="grid grid-cols-1 {groups.length > 1 ? 'xl:grid-cols-2' : ''} gap-6 {loading ? 'opacity-50' : ''}">
		{#each groups as group (group.name)}
			{#if view === 'table'}
				<StandingsTable {group} selected={compare} ontoggle={toggle} {playoffSpots} />
			{:else}
				<div class="panel p-4">
					<h3 class="font-semibold text-espn-red mb-2">{group.name}</h3>
					<Chart option={winPctBars(group)} height={260} />
				</div>
			{/if}
		{/each}
	</div>

	{#if groups.length && view === 'table'}
		<p class="text-xs text-gray-500 mt-4"><span class="inline-block w-1 h-3 bg-green-500 rounded align-middle mr-1"></span>Playoff position (ESPN clinch notes, or top {playoffSpots || 'N'} per conference when none are given)</p>
	{/if}
</div>
