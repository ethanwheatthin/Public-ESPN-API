<script lang="ts">
	import { onMount } from 'svelte';
	import { SPORT_INFO, SPORTS, SPORTS_LEAGUES, SUGGESTED_QUERIES, endpointsFor, leagueName, type SuggestedQuery } from '$lib/api/endpoints';
	import { buildUrl, fetchESPN, timeAgo } from '$lib/api/espnClient';
	import { detectPreviews, parseByAthlete, parseNews, parseScoreboard, parseStandings, parseTeams } from '$lib/api/sportsData';
	import { scoreboardBars, scoreboardBarsHeight } from '$lib/charts/scoreboardChart';
	import { winPctBars } from '$lib/charts/standingsChart';
	import { leaderBars } from '$lib/charts/statsChart';
	import { highlightJson } from '$lib/utils/highlightJson';
	import Chart from '$lib/components/Chart.svelte';
	import ScoreCard from '$lib/components/ScoreCard.svelte';
	import StandingsTable from '$lib/components/StandingsTable.svelte';
	import TeamLogo from '$lib/components/TeamLogo.svelte';

	type View = 'json' | 'scoreboard' | 'standings' | 'leaders' | 'news' | 'teams';

	let sport = $state('football');
	let league = $state('nfl');
	let endpointId = $state('scoreboard');
	let params = $state<Record<string, string>>({});

	let loading = $state(false);
	let error = $state<string | null>(null);
	let data = $state.raw<unknown>(null);
	let status = $state<number | null>(null);
	let elapsed = $state<number | null>(null);
	let view = $state<View>('json');
	let controller: AbortController | undefined;

	const leagues = $derived(SPORTS_LEAGUES[sport] ?? []);
	const endpoints = $derived(endpointsFor(sport));
	const endpoint = $derived(endpoints.find((e) => e.id === endpointId) ?? endpoints[0]);
	const requestUrl = $derived(endpoint && league ? buildUrl(endpoint.url(sport, league), params) : '');
	const missingRequired = $derived(endpoint?.params.filter((p) => p.required && !params[p.name]?.trim()) ?? []);

	const previews = $derived(detectPreviews(data));
	const games = $derived(previews.includes('scoreboard') ? parseScoreboard(data) : []);
	const standings = $derived(previews.includes('standings') ? parseStandings(data) : []);
	const board = $derived(previews.includes('leaders') ? parseByAthlete(data) : null);
	const news = $derived(previews.includes('news') ? parseNews(data) : []);
	const teams = $derived(previews.includes('teams') ? parseTeams(data) : []);
	const json = $derived(data == null ? null : highlightJson(data));

	let leaderStat = $state('');
	const leaderStatDef = $derived(board?.stats.find((s) => s.key === leaderStat) ?? board?.stats[0]);

	const VIEW_LABEL: Record<View, string> = {
		json: 'JSON',
		scoreboard: 'Scoreboard',
		standings: 'Standings',
		leaders: 'Leaders',
		news: 'News',
		teams: 'Teams'
	};

	function pickSport(s: string) {
		sport = s;
		league = SPORTS_LEAGUES[s]?.[0]?.slug ?? '';
		if (!endpointsFor(s).some((e) => e.id === endpointId)) endpointId = endpointsFor(s)[0]?.id ?? 'scoreboard';
		params = {};
	}

	function pickEndpoint(id: string) {
		endpointId = id;
		params = {};
	}

	async function run() {
		if (!endpoint || !league || missingRequired.length) return;
		controller?.abort();
		controller = new AbortController();
		loading = true;
		error = null;
		const t0 = performance.now();
		try {
			const r = await fetchESPN(endpoint.url(sport, league), { params, signal: controller.signal });
			elapsed = Math.round(performance.now() - t0);
			status = r.status;
			if (r.ok) {
				data = r.data;
				const kinds = detectPreviews(r.data);
				view = endpoint.preview && kinds.includes(endpoint.preview) ? endpoint.preview : 'json';
				leaderStat = '';
			} else {
				data = null;
				error = `${r.status ? `HTTP ${r.status}: ` : ''}${r.error}`;
			}
		} catch (e) {
			if (e instanceof DOMException && e.name === 'AbortError') return;
			error = e instanceof Error ? e.message : String(e);
		} finally {
			loading = false;
		}
	}

	function loadSuggested(q: SuggestedQuery) {
		sport = q.sport;
		league = q.league;
		endpointId = q.endpoint;
		params = { ...(q.params ?? {}) };
		run();
	}

	async function copyUrl() {
		try {
			await navigator.clipboard.writeText(requestUrl);
		} catch {
			/* clipboard unavailable */
		}
	}

	onMount(() => {
		run();
		return () => controller?.abort();
	});
</script>

<svelte:head><title>Live Explorer · ESPN Data Dashboard</title></svelte:head>

<div class="max-w-[1200px] mx-auto px-6 md:px-8 pt-12 pb-24">
	<div class="mb-6">
		<h1 class="text-[44px] leading-tight mb-1">API Explorer</h1>
		<p class="text-muted">Pick a sport, league and endpoint. Requests go straight from your browser to ESPN.</p>
	</div>

	<div class="mb-8 segmented w-fit max-w-full">
		{#each SPORTS as s}
			<button class="chip {sport === s ? 'chip-active' : ''}" onclick={() => pickSport(s)}>
				{SPORT_INFO[s]?.name ?? s}
			</button>
		{/each}
	</div>

	<div class="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6">
		<!-- Controls -->
		<aside class="flex flex-col gap-4">
			<div>
				<label for="league" class="text-xs text-muted mb-1 block">League ({leagues.length})</label>
				<select id="league" class="select select-sm bg-surface border-line w-full" bind:value={league}>
					{#each leagues as l}<option value={l.slug}>{l.name}</option>{/each}
				</select>
			</div>

			<div>
				<p class="text-xs text-muted mb-1">Endpoint</p>
				<div class="flex flex-col gap-0.5">
					{#each endpoints as e}
						<button
							class="text-left px-3 py-2 rounded-lg text-sm transition-colors {endpoint?.id === e.id
								? 'bg-line-soft text-ink font-medium'
								: 'text-muted hover:text-ink hover:bg-line-soft/60'}"
							title={e.description}
							aria-current={endpoint?.id === e.id ? 'true' : undefined}
							onclick={() => pickEndpoint(e.id)}
						>
							{e.label}
						</button>
					{/each}
				</div>
			</div>

			{#if endpoint?.params.length}
				<div>
					<div class="flex justify-between items-center mb-1">
						<p class="text-xs text-muted">Parameters</p>
						<button class="btn btn-xs btn-ghost text-muted text-muted" onclick={() => (params = {})}>Clear</button>
					</div>
					<div class="grid grid-cols-2 gap-2">
						{#each endpoint.params as p (p.name)}
							<label class="text-xs text-muted">
								{p.name}{p.required ? ' *' : ''}
								<input
									class="field mt-1"
									type={p.type === 'number' ? 'number' : 'text'}
									placeholder={p.hint}
									value={params[p.name] ?? ''}
									oninput={(e) => (params[p.name] = e.currentTarget.value)}
									onkeydown={(e) => e.key === 'Enter' && run()}
								/>
							</label>
						{/each}
					</div>
				</div>
			{/if}

			<button class="btn-ink btn-md!" disabled={loading || !!missingRequired.length} onclick={run}>
				{loading ? 'Loading…' : 'Send request'}
			</button>
			{#if missingRequired.length}
				<p class="text-xs text-live -mt-2">Required: {missingRequired.map((p) => p.name).join(', ')}</p>
			{/if}

			<div>
				<p class="text-xs text-muted mb-1">Try these</p>
				<div class="flex flex-col items-start gap-2">
					{#each SUGGESTED_QUERIES as q}
						<button class="text-sm text-accent hover:underline text-left" onclick={() => loadSuggested(q)}>{q.label}</button>
					{/each}
				</div>
			</div>
		</aside>

		<!-- Response -->
		<section class="min-w-0 flex flex-col gap-3">
			{#if endpoint}
				<div>
					<h2 class="display text-2xl">{leagueName(league)} {endpoint.label.toLowerCase()}</h2>
					<p class="text-sm text-muted">{endpoint.description}</p>
				</div>
			{/if}
			<div class="panel py-1.5 pr-1.5 pl-4 flex flex-wrap items-center gap-x-3 gap-y-1">
				<span class="font-mono text-xs font-medium text-accent">GET</span>
				<code class="font-mono text-[13px] text-ink break-all flex-1 basis-[calc(100%-3rem)] sm:basis-0 py-1.5">{requestUrl}</code>
				<button class="btn-line" onclick={copyUrl} title="Copy URL">Copy</button>
				<a class="btn-line" href={requestUrl} target="_blank" rel="noopener">Open ↗</a>
			</div>

			{#if error}
				<div class="panel border-live/30 bg-surface p-6 text-center">
					<p class="text-live mb-1">Request failed</p>
					<code class="text-xs text-muted break-all">{error}</code>
				</div>
			{:else if data != null}
				<div class="panel">
					<div class="flex items-center gap-1 border-b border-line px-2 overflow-x-auto">
						{#each ['json', ...previews] as v}
							<button
								class="px-3 py-2 text-sm border-b-2 -mb-px whitespace-nowrap {view === v ? 'border-ink text-accent' : 'border-transparent text-muted hover:text-ink'}"
								onclick={() => (view = v as View)}
							>
								{v === 'json' ? 'JSON' : VIEW_LABEL[v as View]}
							</button>
						{/each}
						<span class="ml-auto text-xs text-muted whitespace-nowrap px-2">{status} · {elapsed} ms</span>
					</div>

					<div class="p-3 {loading ? 'opacity-50' : ''}">
						{#if view === 'json' && json}
							<!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped in highlightJson -->
							<pre class="bg-code border border-line-soft p-3 rounded text-xs overflow-auto max-h-[70vh]">{@html json.html}</pre>
							{#if json.truncated}<p class="text-xs text-live mt-2">Response truncated for display — use “Open ↗” for the full body.</p>{/if}
						{:else if view === 'scoreboard'}
							{#if games.some((g) => g.state !== 'pre')}
								<Chart option={scoreboardBars(games)} height={scoreboardBarsHeight(games)} />
							{/if}
							<div class="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
								{#each games as g (g.id)}<ScoreCard game={g} />{/each}
							</div>
						{:else if view === 'standings'}
							<div class="flex flex-col gap-4">
								{#each standings as group}
									<StandingsTable {group} />
									<Chart option={winPctBars(group)} height={220} />
								{/each}
							</div>
						{:else if view === 'leaders' && board && leaderStatDef}
							<select class="select select-sm bg-surface border-line mb-3" bind:value={leaderStat}>
								{#each board.stats as s}<option value={s.key}>{s.displayName} ({s.category})</option>{/each}
							</select>
							<Chart option={leaderBars(board.athletes, leaderStatDef)} height={520} />
						{:else if view === 'news'}
							<ul class="divide-y divide-line">
								{#each news as n (n.id)}
									<li class="py-2">
										<a href={n.link} target="_blank" rel="noopener" class="hover:text-accent font-medium">{n.headline}</a>
										<p class="text-xs text-muted">{timeAgo(n.published)}</p>
									</li>
								{/each}
							</ul>
						{:else if view === 'teams'}
							<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
								{#each teams as t (t.id)}
									<div class="flex items-center gap-2 p-2 rounded bg-paper">
										<TeamLogo src={t.logo} alt={t.abbrev} size={28} />
										<span class="text-sm truncate">{t.name}</span>
									</div>
								{/each}
							</div>
						{/if}
					</div>
				</div>
			{:else if loading}
				<div class="panel py-16 text-center"><span class="loading loading-spinner text-accent"></span></div>
			{/if}
		</section>
	</div>
</div>
