<script lang="ts">
	import { ESPN } from '$lib/api/endpoints';
	import { fetchESPN, timeAgo, formatDateTime } from '$lib/api/espnClient';
	import { parseNews, type NewsItem } from '$lib/api/sportsData';
	import StateBox from '$lib/components/StateBox.svelte';

	interface Feed {
		id: string;
		label: string;
		sport?: string;
		league?: string;
	}

	const FEEDS: Feed[] = [
		{ id: 'all', label: '🔥 All' },
		{ id: 'nfl', label: '🏈 NFL', sport: 'football', league: 'nfl' },
		{ id: 'nba', label: '🏀 NBA', sport: 'basketball', league: 'nba' },
		{ id: 'mlb', label: '⚾ MLB', sport: 'baseball', league: 'mlb' },
		{ id: 'nhl', label: '🏒 NHL', sport: 'hockey', league: 'nhl' },
		{ id: 'cfb', label: '🎓 College FB', sport: 'football', league: 'college-football' },
		{ id: 'cbb', label: '🎓 College BB', sport: 'basketball', league: 'mens-college-basketball' },
		{ id: 'epl', label: '⚽ Premier League', sport: 'soccer', league: 'eng.1' },
		{ id: 'mls', label: '⚽ MLS', sport: 'soccer', league: 'usa.1' },
		{ id: 'wnba', label: '🏀 WNBA', sport: 'basketball', league: 'wnba' }
	];
	/** Leagues merged into "All" if the Now API is unreachable. */
	const ALL_FALLBACK = ['nfl', 'nba', 'mlb', 'nhl'];
	const PAGE = 24;
	const MAX = 100;

	let feedId = $state('all');
	let limit = $state(PAGE);
	let items = $state<NewsItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let exhausted = $state(false);
	let reloadKey = $state(0);
	let sentinel = $state<HTMLDivElement>();

	const feed = $derived(FEEDS.find((f) => f.id === feedId)!);

	async function fetchFeed(f: Feed, n: number, signal: AbortSignal): Promise<NewsItem[]> {
		if (f.league) {
			const r = await fetchESPN(`${ESPN.SITE_V2}/sports/${f.sport}/${f.league}/news`, { params: { limit: n }, signal });
			if (!r.ok) throw new Error(r.error);
			return parseNews(r.data);
		}
		const r = await fetchESPN(ESPN.NOW, { params: { limit: n }, signal });
		if (r.ok) return parseNews(r.data);
		// Fallback: merge league feeds, newest first, de-duplicated by headline.
		const lists = await Promise.all(
			FEEDS.filter((x) => ALL_FALLBACK.includes(x.id)).map((x) => fetchFeed(x, Math.ceil(n / 2), signal).catch(() => []))
		);
		const seen = new Set<string>();
		return lists
			.flat()
			.filter((i) => !seen.has(i.headline) && seen.add(i.headline))
			.sort((a, b) => b.published.localeCompare(a.published))
			.slice(0, n);
	}

	// New feed → reset paging.
	$effect(() => {
		void feedId;
		limit = PAGE;
		exhausted = false;
		items = [];
	});

	$effect(() => {
		const f = feed,
			n = limit;
		void reloadKey;
		const ctrl = new AbortController();
		loading = true;
		error = null;
		fetchFeed(f, n, ctrl.signal)
			.then((list) => {
				if (ctrl.signal.aborted) return;
				exhausted = list.length < n || n >= MAX;
				items = list;
			})
			.catch((e) => {
				if (!ctrl.signal.aborted) error = e instanceof Error ? e.message : String(e);
			})
			.finally(() => {
				if (!ctrl.signal.aborted) loading = false;
			});
		return () => ctrl.abort();
	});

	// Infinite scroll: grow the page when the sentinel comes into view.
	$effect(() => {
		if (!sentinel) return;
		const io = new IntersectionObserver((entries) => {
			if (entries[0].isIntersecting && !loading && !exhausted && items.length) limit = Math.min(limit + PAGE, MAX);
		}, { rootMargin: '400px' });
		io.observe(sentinel);
		return () => io.disconnect();
	});
</script>

<svelte:head><title>News · ESPN Data Dashboard</title></svelte:head>

<div class="container mx-auto px-4 py-6 max-w-7xl">
	<div class="mb-5">
		<h1 class="text-3xl font-bold text-white">📰 News Feed</h1>
		<p class="text-gray-400 text-sm">Latest ESPN headlines. Articles open on ESPN.com.</p>
	</div>

	<div class="flex gap-2 overflow-x-auto pb-1 mb-6 sticky top-16 z-10 bg-espn-darker/90 backdrop-blur py-2">
		{#each FEEDS as f}
			<button class="chip {feedId === f.id ? 'chip-active' : ''}" onclick={() => (feedId = f.id)}>{f.label}</button>
		{/each}
	</div>

	<StateBox loading={loading && !items.length} error={items.length ? null : error} empty={!loading && !error && !items.length} emptyText="No articles in this feed." onretry={() => reloadKey++} />

	<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
		{#each items as n, i (n.id + i)}
			<a href={n.link} target="_blank" rel="noopener" class="panel overflow-hidden flex flex-col hover:border-espn-red/50 transition-colors group">
				{#if n.image}
					<img src={n.image} alt="" class="aspect-video object-cover w-full bg-gray-900" loading="lazy" />
				{:else}
					<div class="aspect-video bg-gradient-to-br from-espn-red/30 to-espn-dark grid place-items-center text-4xl">📰</div>
				{/if}
				<div class="p-4 flex flex-col gap-2 flex-1">
					<div class="flex flex-wrap gap-1">
						{#each n.tags.length ? n.tags : [feed.id === 'all' ? 'ESPN' : feed.label.replace(/^\S+\s/, '')] as t}
							<span class="badge badge-sm bg-espn-red/20 text-espn-red border-0">{t}</span>
						{/each}
						{#if n.premium}<span class="badge badge-sm badge-warning">ESPN+</span>{/if}
					</div>
					<h2 class="font-semibold leading-snug group-hover:text-espn-red transition-colors">{n.headline}</h2>
					{#if n.description}<p class="text-sm text-gray-400 line-clamp-3">{n.description}</p>{/if}
					<p class="text-xs text-gray-500 mt-auto" title={formatDateTime(n.published)}>{timeAgo(n.published)}</p>
				</div>
			</a>
		{/each}
	</div>

	<div bind:this={sentinel} class="py-8 text-center">
		{#if loading && items.length}
			<span class="loading loading-dots text-espn-red"></span>
		{:else if !exhausted && items.length}
			<button class="btn btn-sm btn-outline" onclick={() => (limit = Math.min(limit + PAGE, MAX))}>Load more</button>
		{:else if items.length}
			<p class="text-xs text-gray-600">That's everything for now.</p>
		{/if}
	</div>
</div>
