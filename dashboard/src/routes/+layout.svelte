<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();

	const navItems = [
		{ path: '/', label: 'Home' },
		{ path: '/explorer', label: 'Explorer' },
		{ path: '/dashboard/scores', label: 'Scores' },
		{ path: '/dashboard/standings', label: 'Standings' },
		{ path: '/dashboard/stats', label: 'Stats' },
		{ path: '/news', label: 'News' }
	];

	let menuOpen = $state(false);

	function isActive(path: string): boolean {
		const p = page.url.pathname;
		return p === path || (path !== '/' && p.startsWith(path));
	}
</script>

<svelte:head>
	<title>ESPN Data Dashboard</title>
</svelte:head>

<nav class="navbar bg-espn-darker/95 backdrop-blur border-b border-gray-800 sticky top-0 z-50 px-4">
	<div class="navbar-start">
		<a href="/" class="text-xl font-bold text-espn-red flex items-center gap-2">
			<span class="text-2xl">⚡</span> ESPN Explorer
		</a>
	</div>
	<div class="navbar-center hidden lg:flex">
		<ul class="menu menu-horizontal px-1 gap-1">
			{#each navItems as item}
				<li>
					<a href={item.path} class={isActive(item.path) ? 'bg-espn-red/20 text-espn-red' : 'hover:bg-gray-800'}>
						{item.label}
					</a>
				</li>
			{/each}
		</ul>
	</div>
	<div class="navbar-end">
		<button class="btn btn-ghost btn-sm lg:hidden" aria-label="Menu" onclick={() => (menuOpen = !menuOpen)}>☰</button>
	</div>
</nav>
{#if menuOpen}
	<ul class="menu bg-espn-darker border-b border-gray-800 lg:hidden w-full">
		{#each navItems as item}
			<li>
				<a href={item.path} onclick={() => (menuOpen = false)} class={isActive(item.path) ? 'text-espn-red' : ''}>{item.label}</a>
			</li>
		{/each}
	</ul>
{/if}

<main class="min-h-screen bg-gradient-to-br from-espn-darker via-gray-950 to-espn-dark/50">
	{@render children()}
</main>

<footer class="border-t border-gray-800 py-6 text-center text-xs text-gray-500">
	<p>
		Built as a demo for
		<a href="https://github.com/ethanwheatthin/Public-ESPN-API" target="_blank" rel="noopener" class="text-espn-red hover:underline">Public-ESPN-API</a>
	</p>
	<p class="mt-1">Data from ESPN public APIs — not affiliated with or endorsed by ESPN.</p>
</footer>
