<script lang="ts">
	import { page } from '$app/stores';
	import type { Component } from 'svelte';

	const navItems = [
		{ path: '/', label: 'Home' },
		{ path: '/explorer', label: 'Explorer' },
		{ path: '/dashboard/scores', label: 'Scores' },
		{ path: '/dashboard/standings', label: 'Standings' },
		{ path: '/dashboard/stats', label: 'Stats' },
		{ path: '/news', label: 'News' }
	];

	function isActive(path: string): boolean {
		return $page.url.pathname === path || (path !== '/' && $page.url.pathname.startsWith(path));
	}
</script>

<nav class="navbar bg-espn-darker/95 backdrop-blur border-b border-gray-800 sticky top-0 z-50">
	<div class="navbar-start">
		<a href="/" class="text-xl font-bold text-espn-red flex items-center gap-2">
			<span class="text-2xl">⚡</span> ESPN Explorer
		</a>
	</div>
	<div class="navbar-center hidden lg:flex">
		<ul class="menu menu-horizontal px-1 gap-1">
			{#each navItems as item}
				<li>
					<a href={item.path} class={[isActive(item.path) ? 'active bg-espn-red/20 text-espn-red' : 'hover:bg-gray-800'].join(' ')}>
						{item.label}
					</a>
				</li>
			{/each}
		</ul>
	</div>
	<div class="navbar-end">
		<a href="/explorer" class="btn btn-sm btn-ghost text-espn-red hidden sm:flex">Live Explorer →</a>
	</div>
</nav>

<main class="min-h-screen bg-gradient-to-br from-espn-darker via-gray-950 to-espn-dark/50">
	<slot />
</main>

<footer class="border-t border-gray-800 py-6 text-center text-xs text-gray-500 mt-12">
	<p>Built as a demo for <a href="https://github.com/ethanwheatthin/Public-ESPN-API" target="_blank" class="text-espn-red hover:underline">Public-ESPN-API</a></p>
	<p class="mt-1">Data sourced from ESPN public APIs — not affiliated with or endorsed by ESPN.</p>
</footer>
