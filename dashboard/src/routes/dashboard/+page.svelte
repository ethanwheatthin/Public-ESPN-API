<script lang="ts">
	const demos = [
		{ path: '/dashboard/scores', icon: '🏟️', title: 'Live Scoreboard', desc: 'Auto-refreshing scores, linescores and a per-game momentum chart.' },
		{ path: '/dashboard/standings', icon: '🏆', title: 'Standings', desc: 'Sortable conference/division tables, win % bars and head-to-head radar.' },
		{ path: '/dashboard/stats', icon: '📊', title: 'Player Stats', desc: 'Stat leaderboards, player breakdowns and multi-player comparison.' }
	];
</script>

<svelte:head><title>Dashboards · ESPN Data Dashboard</title></svelte:head>

<div class="container mx-auto px-4 py-8 max-w-5xl">
	<h1 class="text-3xl font-bold text-white mb-6">Dashboards</h1>
	<div class="grid grid-cols-1 md:grid-cols-3 gap-5">
		{#each demos as d}
			<a href={d.path} class="panel p-5 hover:border-espn-red/50 transition-colors group">
				<p class="text-3xl mb-2">{d.icon}</p>
				<h2 class="font-semibold text-lg group-hover:text-espn-red">{d.title}</h2>
				<p class="text-sm text-gray-400 mt-1">{d.desc}</p>
			</a>
		{/each}
	</div>
</div>
