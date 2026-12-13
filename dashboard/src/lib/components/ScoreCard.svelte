<script lang="ts">
	import type { GameView, TeamSide } from '$lib/api/sportsData';
	import { formatTime } from '$lib/api/espnClient';
	import TeamLogo from './TeamLogo.svelte';

	let { game, selected = false, onselect }: { game: GameView; selected?: boolean; onselect?: (g: GameView) => void } = $props();

	const periods = $derived(Math.max(game.home.linescores.length, game.away.linescores.length));
	const dim = (side: TeamSide) => game.state === 'post' && !side.winner && (game.home.winner || game.away.winner);
</script>

{#snippet row(side: TeamSide)}
	<div class="flex items-center gap-3 py-1.5 {dim(side) ? 'opacity-50' : ''}">
		<TeamLogo src={side.logo} alt={side.abbrev} size={28} />
		<div class="flex-1 min-w-0">
			<p class="font-semibold truncate">{side.shortName}</p>
			{#if side.record}<p class="text-xs text-gray-500">{side.record}</p>{/if}
		</div>
		{#if game.state !== 'pre'}
			<span class="text-2xl font-bold tabular-nums {side.winner ? 'text-white' : 'text-gray-300'}">{side.scoreDisplay || '–'}</span>
		{/if}
	</div>
{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_tabindex (role is button when clickable) -->
<div
	class="panel p-4 transition-colors {onselect ? 'cursor-pointer hover:border-espn-red/50' : ''} {selected ? 'border-espn-red!' : ''}"
	role={onselect ? 'button' : undefined}
	tabindex={onselect ? 0 : undefined}
	onclick={() => onselect?.(game)}
	onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onselect?.(game)}
>
	<div class="flex items-center justify-between text-xs mb-2">
		{#if game.state === 'in'}
			<span class="badge badge-sm bg-espn-red border-0 text-white gap-1"><span class="animate-pulse">●</span> {game.detail || 'LIVE'}</span>
		{:else if game.state === 'post'}
			<span class="text-gray-400 font-semibold">{game.detail || 'Final'}</span>
		{:else}
			<span class="text-gray-400">{formatTime(game.date)}</span>
		{/if}
		{#if game.broadcast}<span class="text-gray-500 truncate ml-2">{game.broadcast}</span>{/if}
	</div>
	{@render row(game.away)}
	{@render row(game.home)}

	{#if periods > 0}
		<div class="overflow-x-auto mt-2">
			<table class="text-xs text-gray-400 w-full tabular-nums">
				<thead>
					<tr>
						<th class="text-left font-normal"></th>
						{#each Array(periods) as _, i}<th class="font-normal px-1">{i + 1}</th>{/each}
						<th class="font-semibold px-1 text-gray-300">T</th>
					</tr>
				</thead>
				<tbody>
					{#each [game.away, game.home] as side}
						<tr>
							<td class="pr-2">{side.abbrev}</td>
							{#each Array(periods) as _, i}<td class="text-center px-1">{side.linescores[i] ?? '-'}</td>{/each}
							<td class="text-center px-1 text-gray-200 font-semibold">{side.scoreDisplay}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
	{#if game.venue}<p class="text-xs text-gray-600 mt-2 truncate">{game.venue}</p>{/if}
</div>
