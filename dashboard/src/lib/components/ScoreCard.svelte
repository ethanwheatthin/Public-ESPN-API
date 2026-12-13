<script lang="ts">
	import type { GameView, TeamSide } from '$lib/api/sportsData';
	import { formatTime } from '$lib/api/espnClient';

	let {
		game,
		selected = false,
		compact = false,
		onselect
	}: { game: GameView; selected?: boolean; compact?: boolean; onselect?: (g: GameView) => void } = $props();

	const periods = $derived(compact ? 0 : Math.max(game.home.linescores.length, game.away.linescores.length));
	const decided = $derived(game.state === 'post' && (game.home.winner || game.away.winner));
	const chip = (side: TeamSide) => (side.color && /^[0-9a-f]{6}$/i.test(side.color) ? `#${side.color}` : '#8A857A');
</script>

{#snippet row(side: TeamSide)}
	<div class="flex items-center gap-2.5 {decided && !side.winner ? 'text-[#8A857A]' : ''}">
		<span class="w-2.5 h-2.5 rounded-[3px] shrink-0" style="background:{chip(side)}"></span>
		<span class="flex-1 min-w-0 truncate {side.winner || game.state === 'in' ? 'font-semibold' : ''}">
			{side.shortName}
			{#if side.record && game.state !== 'post'}<span class="text-xs text-muted font-normal ml-1">{side.record}</span>{/if}
		</span>
		{#if game.state !== 'pre'}
			<span class="num font-semibold {compact ? 'text-xl' : 'text-[22px]'}">{side.scoreDisplay || '–'}</span>
		{/if}
	</div>
{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_tabindex (role is button when clickable) -->
<div
	class="bg-surface rounded-xl px-5 py-[18px] transition-colors {selected ? 'border-[1.5px] border-ink' : 'border border-line'} {onselect ? 'cursor-pointer hover:border-ink/40' : ''}"
	role={onselect ? 'button' : undefined}
	tabindex={onselect ? 0 : undefined}
	aria-pressed={onselect ? selected : undefined}
	onclick={() => onselect?.(game)}
	onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onselect?.(game)}
>
	<div class="flex justify-between text-xs mb-3.5 gap-2">
		{#if game.state === 'in'}
			<span class="text-live font-semibold flex items-center gap-1.5"><span class="live-dot"></span>{game.detail || 'Live'}</span>
		{:else if game.state === 'post'}
			<span class="text-muted font-semibold">{game.detail || 'Final'}</span>
		{:else}
			<span class="text-muted">{formatTime(game.date)}</span>
		{/if}
		{#if game.broadcast}<span class="text-muted truncate">{game.broadcast}</span>{/if}
	</div>
	<div class="flex flex-col gap-2.5">
		{@render row(game.away)}
		{@render row(game.home)}
	</div>

	{#if periods > 0}
		<table class="w-full mt-3.5 text-xs num border-separate border-spacing-0">
			<thead>
				<tr>
					<th scope="col" class="text-left font-normal text-muted py-1 border-b border-line-soft w-[40%]"><span class="sr-only">Team</span></th>
					{#each Array(periods) as _, i}<th scope="col" class="font-normal text-muted py-1 border-b border-line-soft">{i + 1}</th>{/each}
					<th scope="col" class="font-medium text-ink py-1 border-b border-line-soft">T</th>
				</tr>
			</thead>
			<tbody>
				{#each [game.away, game.home] as side}
					<tr>
						<th scope="row" class="text-left font-normal text-muted py-0.5">{side.abbrev}</th>
						{#each Array(periods) as _, i}<td class="text-center text-muted py-0.5">{side.linescores[i] ?? '–'}</td>{/each}
						<td class="text-center text-ink py-0.5">{side.scoreDisplay}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	{/if}
	{#if game.venue && game.state === 'pre' && !compact}<p class="text-xs text-muted mt-3.5 truncate">{game.venue}</p>{/if}
</div>
