<script lang="ts">
	const demos = [
		{ path: '/dashboard/scores', title: 'Live Scoreboard', desc: 'Auto-refreshing scores, linescores and a per-game momentum chart.' },
		{ path: '/dashboard/standings', title: 'Standings', desc: 'Sortable conference/division tables, win % bars and head-to-head radar.' },
		{ path: '/dashboard/stats', title: 'Player Stats', desc: 'Stat leaderboards, player breakdowns and multi-player comparison.' }
	];
</script>

<svelte:head><title>Dashboards · ESPN Data Dashboard</title></svelte:head>

<div class="max-w-[1200px] mx-auto px-6 md:px-8 pt-12 pb-24">
	<h1 class="text-[44px] leading-tight mb-8">Dashboards</h1>
	<div class="grid grid-cols-1 md:grid-cols-3 gap-5">
		{#each demos as d}
			<a href={d.path} class="panel p-5 hover:border-ink/40 transition-colors group">
								<h2 class="font-semibold text-lg group-hover:text-accent">{d.title}</h2>
				<p class="text-sm text-muted mt-1">{d.desc}</p>
			</a>
		{/each}
	</div>
</div>
