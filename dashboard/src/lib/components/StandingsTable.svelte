<script lang="ts">
	import { STANDING_COLUMNS, winPct, type StandingsGroup, type StandingRow } from '$lib/api/sportsData';
	import TeamLogo from './TeamLogo.svelte';

	let {
		group,
		selected = [],
		ontoggle,
		playoffSpots = 0
	}: {
		group: StandingsGroup;
		selected?: string[];
		ontoggle?: (row: StandingRow) => void;
		/** Highlight the top N rows as playoff spots when ESPN gives no clinch note. */
		playoffSpots?: number;
	} = $props();

	let sortKey = $state<string | null>(null);
	let sortDesc = $state(true);

	const columns = $derived(
		STANDING_COLUMNS.filter((k) => group.rows.some((r) => r.stats[k] && r.stats[k].display !== '')).slice(0, 7)
	);

	const rows = $derived.by(() => {
		if (!sortKey) return group.rows;
		const k = sortKey;
		const val = (r: StandingRow) => (k === '__pct' ? winPct(r) : r.stats[k]?.value) ?? -Infinity;
		return [...group.rows].sort((a, b) => (sortDesc ? val(b) - val(a) : val(a) - val(b)));
	});

	function sortBy(k: string) {
		if (sortKey === k) sortDesc = !sortDesc;
		else {
			sortKey = k;
			sortDesc = k !== 'losses' && k !== 'gamesBehind' && k !== 'pointsAgainst';
		}
	}

	const label = (k: string) => group.rows.find((r) => r.stats[k])?.stats[k].label ?? k;
	const isPlayoff = (r: StandingRow, i: number) =>
		r.note?.description
			? /clinch|playoff|qualif|champions|promot|berth/i.test(r.note.description) && !/eliminat|relegat/i.test(r.note.description)
			: !sortKey && i < playoffSpots;
</script>

<div class="panel overflow-hidden">
	<h3 class="px-4 py-3 font-semibold text-espn-red border-b border-gray-800">{group.name}</h3>
	<div class="overflow-x-auto">
		<table class="table table-sm">
			<thead>
				<tr class="text-gray-500">
					<th class="w-8">#</th>
					<th>Team</th>
					{#each columns as k}
						<th class="text-right cursor-pointer select-none hover:text-espn-red" onclick={() => sortBy(k)}>
							{label(k)}{sortKey === k ? (sortDesc ? ' ▾' : ' ▴') : ''}
						</th>
					{/each}
					<th class="min-w-28 cursor-pointer select-none hover:text-espn-red" onclick={() => sortBy('__pct')}>
						Win %{sortKey === '__pct' ? (sortDesc ? ' ▾' : ' ▴') : ''}
					</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as row, i (row.teamId + row.name)}
					{@const pct = winPct(row)}
					{@const playoff = isPlayoff(row, i)}
					<tr
						class="hover:bg-white/5 {ontoggle ? 'cursor-pointer' : ''} {selected.includes(row.teamId) ? 'bg-espn-red/10' : ''}"
						onclick={() => ontoggle?.(row)}
					>
						<td class="text-gray-500 tabular-nums">
							<div class="flex items-center gap-1.5">
								<span class="w-1 h-4 rounded {playoff ? 'bg-green-500' : 'bg-transparent'}"></span>{i + 1}
							</div>
						</td>
						<td>
							<div class="flex items-center gap-2">
								<TeamLogo src={row.logo} alt={row.abbrev} size={20} />
								<span class="whitespace-nowrap">{row.name}</span>
								{#if row.note?.description}
									<span class="text-[10px] text-gray-500 hidden md:inline truncate max-w-32" title={row.note.description}>· {row.note.description}</span>
								{/if}
							</div>
						</td>
						{#each columns as k}
							<td class="text-right tabular-nums text-gray-300">{row.stats[k]?.display ?? ''}</td>
						{/each}
						<td>
							{#if pct != null}
								<div class="flex items-center gap-2">
									<div class="stat-bar flex-1"><div class="stat-bar-fill {pct >= 0.5 ? 'bg-espn-red' : 'bg-gray-500'}" style="width:{pct * 100}%"></div></div>
									<span class="text-xs tabular-nums text-gray-400 w-10 text-right">{(pct * 100).toFixed(1)}</span>
								</div>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
