<script lang="ts">
	import { SPORT_INFO, SPORTS_LEAGUES } from '$lib/api/endpoints';

	let {
		sport = $bindable(),
		league = $bindable(),
		sports,
		leagues
	}: {
		sport: string;
		league: string;
		/** Sports to offer (default: all with leagues). */
		sports?: string[];
		/** Optional per-sport league whitelist. */
		leagues?: Record<string, string[]>;
	} = $props();

	const sportList = $derived(sports ?? Object.keys(SPORT_INFO).filter((s) => SPORTS_LEAGUES[s]?.length));
	const leagueList = $derived((SPORTS_LEAGUES[sport] ?? []).filter((l) => !leagues?.[sport] || leagues[sport].includes(l.slug)));

	function pickSport(s: string) {
		sport = s;
		const allowed = (SPORTS_LEAGUES[s] ?? []).filter((l) => !leagues?.[s] || leagues[s].includes(l.slug));
		league = allowed[0]?.slug ?? '';
	}
</script>

<div class="flex flex-wrap items-center gap-3">
	<div class="segmented" role="tablist" aria-label="Sport">
		{#each sportList as s}
			<button role="tab" aria-selected={sport === s} class="chip {sport === s ? 'chip-active' : ''}" onclick={() => pickSport(s)}>
				{SPORT_INFO[s]?.name ?? s}
			</button>
		{/each}
	</div>
	{#if leagueList.length > 1}
		<select class="select select-sm bg-surface border-line w-auto max-w-xs" bind:value={league} aria-label="League">
			{#each leagueList as l}<option value={l.slug}>{l.name}</option>{/each}
		</select>
	{/if}
</div>
