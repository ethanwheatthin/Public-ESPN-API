<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();

	const navItems = [
		{ path: '/explorer', label: 'Explorer' },
		{ path: '/dashboard/scores', label: 'Scores' },
		{ path: '/dashboard/standings', label: 'Standings' },
		{ path: '/dashboard/stats', label: 'Stats' },
		{ path: '/news', label: 'News' }
	];

	let menuOpen = $state(false);

	const isActive = (path: string) => page.url.pathname.startsWith(path);
</script>

<svelte:head>
	<title>Public ESPN API · Dashboard</title>
</svelte:head>

<header class="border-b border-line bg-paper/90 backdrop-blur sticky top-0 z-50">
	<nav class="max-w-[1200px] mx-auto px-6 md:px-8 h-16 flex items-center gap-8">
		<a href="/" class="flex items-center gap-2.5 font-semibold text-[15px] shrink-0">
			<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
				<rect x="1" y="1" width="20" height="20" rx="5" fill="#1A1915" />
				<path d="M6 14.5h3.2V7.5M12.8 7.5h3.2v7" stroke="#F8F7F3" stroke-width="1.8" fill="none" stroke-linecap="round" />
			</svg>
			Public ESPN API
		</a>
		<div class="hidden md:flex gap-6 text-sm">
			{#each navItems as item}
				<a href={item.path} class={isActive(item.path) ? 'text-ink font-medium' : 'text-muted hover:text-ink'} aria-current={isActive(item.path) ? 'page' : undefined}>
					{item.label}
				</a>
			{/each}
		</div>
		<div class="ml-auto flex items-center gap-4">
			<a href="https://github.com/ethanwheatthin/Public-ESPN-API" target="_blank" rel="noopener" class="hidden sm:inline text-sm text-muted hover:text-ink">GitHub</a>
			<a href="/explorer" class="btn-ink hidden sm:inline-flex">Open Explorer</a>
			<button class="md:hidden p-2 -mr-2 text-muted" aria-label="Menu" aria-expanded={menuOpen} onclick={() => (menuOpen = !menuOpen)}>
				<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
			</button>
		</div>
	</nav>
	{#if menuOpen}
		<div class="md:hidden border-t border-line px-6 py-3 flex flex-col gap-1">
			{#each navItems as item}
				<a href={item.path} onclick={() => (menuOpen = false)} class="py-2 {isActive(item.path) ? 'text-ink font-medium' : 'text-muted'}">{item.label}</a>
			{/each}
		</div>
	{/if}
</header>

<main class="min-h-[calc(100vh-8rem)]">
	{@render children()}
</main>

<footer class="border-t border-line">
	<div class="max-w-[1200px] mx-auto px-6 md:px-8 py-7 flex flex-wrap justify-between gap-4 text-[13px] text-muted">
		<span>Unofficial. Not affiliated with or endorsed by ESPN.</span>
		<a href="https://github.com/ethanwheatthin/Public-ESPN-API" target="_blank" rel="noopener" class="hover:text-ink">Open source · MIT</a>
	</div>
</footer>
