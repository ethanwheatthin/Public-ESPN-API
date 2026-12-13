<script lang="ts">
	import { ESPN, SPORTS_LEAGUES, SUGGESTED_QUERIES, SPORT_INFO } from '$lib/api/endpoints';
	import { fetchESPN, getTodayDate, debounce } from '$lib/api/espnClient';
	import type { ESPNEvent, ESPNTeam, ESPTeam, ESPNLeader, ESPNStatLeader, ESPNStandingsGroup, ESPNNewsArticle, SelectedConfig } from '$lib/api/sportsData';

	let selectedSport = 'football';
	let selectedLeague: string | undefined = 'nfl';
	let selectedEndpoint = '/scoreboard';
	let customParams: Record<string, string> = {};
	let isLoading = false;
	let responseError: string | null = null;
	let responseRaw: unknown = null;
	let previewMode: 'json' | 'visual' | null = null;

	const sports = Object.keys(SPORTS_LEAGUES).filter(s => SPORTS_LEAGUES[s]?.length > 0);
	const leagues = selectedSport ? (SPORTS_LEAGUES[selectedSport] || []) : [];

	function getAvailableEndpoints(): string[] {
		const endpoints: Record<string, string[]> = {
			football: [
				{ name: 'Scoreboard', path: '/scoreboard' },
				{ name: 'Teams', path: '/teams' },
				{ name: 'Standings', path: '/standings' },
				{ name: 'Rankings', path: '/rankings' },
				{ name: 'Calendar', path: '/calendar' },
			],
			basketball: [
				{ name: 'Scoreboard', path: '/scoreboard' },
				{ name: 'Teams', path: '/teams' },
				{ name: 'Standings', path: '/standings' },
			],
			baseball: [
				{ name: 'Scoreboard', path: '/scoreboard' },
				{ name: 'Teams', path: '/teams' },
				{ name: 'Standings', path: '/standings' },
				{ name: 'Leaders', path: '/leaders' },
			],
			hockey: [
				{ name: 'Scoreboard', path: '/scoreboard' },
				{ name: 'Teams', path: '/teams' },
				{ name: 'Standings', path: '/standings' },
				{ name: 'Injuries', path: '/injuries' },
			],
			soccer: [
				{ name: 'Scoreboard', path: '/scoreboard' },
				{ name: 'Teams', path: '/teams' },
				{ name: 'Standings', path: '/standings' },
				{ name: 'News', path: '/news' },
			],
			golf: [
				{ name: 'Leaders', path: '/leaders' },
				{ name: 'Rankings', path: '/rankings' },
			],
			racing: [
				{ name: 'Calendar', path: '/calendar' },
			],
			tennis: [
				{ name: 'Teams', path: '/teams' },
				{ name: 'Rankings', path: '/rankings' },
			],
			mma: [
				{ name: 'Events', path: '/events' },
			],
			rugby: [
				{ name: 'Scoreboard', path: '/scoreboard' },
				{ name: 'Standings', path: '/standings' },
			],
			lacrosse: [
				{ name: 'Rankings', path: '/rankings' },
			],
			volleyball: [
				{ name: 'Scoreboard', path: '/scoreboard' },
			],
			cricket: [
				{ name: 'Scoreboard', path: '/scoreboard' },
			],
			field-hockey: [
				{ name: 'Teams', path: '/teams' },
			],
			australian-football: [
				{ name: 'Standings', path: '/standings' },
				{ name: 'Teams', path: '/teams' },
			],
			water-polo: [
				{ name: 'Scoreboard', path: '/scoreboard' },
			],
		};

		const sportEndpoints = endpoints[selectedSport as keyof typeof endpoints];
		if (!sportEndpoints) return [];
		return (sportEndpoints as unknown as { path: string }[]).map(e => e.path);
	}

	function buildUrl(): string {
		if (!selectedLeague) return '';

		const endpoint = selectedEndpoint || '/scoreboard';
		const trimmed = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
		let url = `${ESPN.SITE_V2}/sports/${selectedSport}/${selectedLeague}/${trimmed}`;

		const params: Record<string, string> = {};
		if (customParams.dates || customParams.date) {
			params.dates = customParams.dates || customParams.date;
		}
		if (customParams.limit) params.limit = customParams.limit;
		if (customParams.page) params.page = customParams.page;
		if (customParams.season || customParams.seasonYear) params.season = customParams.season || customParams.seasonYear;
		if (customParams.week) params.week = customParams.week;

		const qs = Object.keys(params).length > 0 ? `?${new URLSearchParams(params).toString()}` : '';
		return url + qs;
	}

	let rawResult: string | null = null;

	async function executeQuery() {
		const url = buildUrl();
		if (!url) return;

		isLoading = true;
		responseError = null;
		responseRaw = null;
		rawResult = null;
		previewMode = null;

		try {
			const result = await fetchESPN(url, { params: customParams });
			if (result.ok) {
				responseRaw = result.data;
			} else {
				responseError = `HTTP ${result.status}: ${result.error}`;
			}
		} catch (err) {
			responseError = err instanceof Error ? err.message : String(err);
		} finally {
			isLoading = false;
		}
	}

	const debouncedExecute = debounce(executeQuery, 500);

	function onSelectSport(sport: string) {
		selectedSport = sport;
		if (SPORTS_LEAGUES[sport]?.length > 0) {
			selectedLeague = SPORTS_LEAGUES[sport][0].slug;
		} else {
			selectedLeague = undefined;
		}
		responseRaw = null;
		responseError = null;
		previewMode = null;
	}

	function loadSuggested(index: number) {
		const q = SUGGESTED_QUERIES[index];
		if (!q) return;
		onSelectSport(q.sport);
		selectedLeague = q.league;
		const trimmed = (q.path || '').startsWith('/') ? q.path.slice(1) : q.path;
		selectedEndpoint = '/' + trimmed.split('?')[0];

		const qs = new URLSearchParams((q.path || '').split('?').slice(1).join('?'));
		for (const [key, value] of qs.entries()) {
			customParams[key] = value;
		}

		executeQuery();
	}

	function clearFilters() {
		selectedEndpoint = getAvailableEndpoints()[0] || '/scoreboard';
		customParams = {};
		responseRaw = null;
		responseError = null;
		previewMode = null;
	}

	// Preview mode switching
	function setPreview(mode: 'json' | 'visual') {
		if (mode === 'visual' && !responseRaw) {
			return; // Can't visualize nothing
		}
		previewMode = mode;
	}

	// Parse scoreboard data for visualization
	let parsedScoreboard: ESPNEvent[] | null = null;
	let parsedStandings: ESPNStandingsGroup[] | null = null;
	let parsedLeaders: ESPNStatLeader[] | null = null;
	let parsedNews: ESPNNewsArticle[] | null = null;

	function parseResponse() {
		if (!responseRaw) return;

		const data = responseRaw as Record<string, unknown>;

		// Scoreboard
		if (data.events && Array.isArray(data.events)) {
			parsedScoreboard = data.events as ESPNEvent[];
		} else if (Array.isArray(data.leagues) && data.leagues.length > 0) {
			const league = data.leagues[0] as Record<string, unknown>;
			if (league.sports?.calendar?.events?.listItems && Array.isArray(league.sports.calendar.events.listItems)) {
				parsedScoreboard = league.sports.calendar.events.listItems as ESPNEvent[];
			}
		}

		// Standings - check leagues array for standings groups
		if (Array.isArray(data.leagues) && data.leagues.length > 0) {
			for (const league of data.leagues) {
				const l = league as Record<string, unknown>;
				if (l.standings?.groups && Array.isArray(l.standings.groups)) {
					parsedStandings = l.standings.groups as ESPNStandingsGroup[];
					break;
				}
				if (l.groups && Array.isArray(l.groups)) {
					parsedStandings = l.groups as ESPNStandingsGroup[];
					break;
				}
			}
		}

		// Leaders
		if (data.leaders && Array.isArray(data.leaders)) {
			const leaders = data.leaders as Array<Record<string, unknown>>;
			parsedLeaders = [];
			for (const leader of leaders) {
				if (leader.athletes && Array.isArray(leader.athletes)) {
					(leader.athletes as ESPNStatLeader[]).forEach(a => parsedLeaders!.push(a));
				}
			}
		}

		// News
		if (data.items && Array.isArray(data.items)) {
			parsedNews = data.items as ESPNNewsArticle[];
		}
	}

	// Format date for display
	function formatDate(dateStr: string): string {
		try {
			const d = new Date(dateStr);
			return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
		} catch {
			return dateStr;
		}
	}

	function formatTime(timeStr: string): string {
		try {
			const d = new Date(timeStr);
			return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
		} catch {
			return timeStr;
		}
	}

	function getTeamLogo(team: ESPTeam | ESPNTeam | null | undefined): string | undefined {
		if (!team) return undefined;
		const logos = (team as Record<string, unknown>).logos as ESPNLogo[] | undefined || team.logos;
		if (logos?.[0]?.href) return logos[0].href;
		return undefined;
	}

	function getTeamName(team: ESPTeam | ESPNTeam | null | undefined): string {
		if (!team) return '';
		return (team as Record<string, unknown>).displayName || team.displayName || team.name || team.shortDisplayName || 'Unknown';
	}

	// Re-parse whenever responseRaw changes
	$effect(() => {
		if (responseRaw) parseResponse();
	});

	$effect(() => {
		debouncedExecute();
		return () => debouncedExecute.cancel();
	});
</script>

<div class="container mx-auto px-4 py-6 max-w-7xl">
	<!-- Header -->
	<div class="mb-8">
		<h1 class="text-3xl font-bold text-white mb-2">🔍 Live API Explorer</h1>
		<p class="text-gray-400">Browse ESPN's public API endpoints. Pick a sport, league, and endpoint to see live data.</p>
	</div>

	<!-- Sport Selector -->
	<div class="mb-6">
		<label class="label-text text-sm text-gray-500 mb-2 block">Sport</label>
		<div class="flex flex-wrap gap-2">
			{#each sports as sport}
				<button
					class={[
						'sport-tab',
						selectedSport === sport ? 'sport-tab-active' : ''
					].join(' ')}
					onclick={() => onSelectSport(sport)}
				>
					<span class="mr-1">{SPORT_INFO[sport]?.icon}</span>
					{SPORT_INFO[sport]?.name || sport}
				</button>
			{/each}
		</div>
	</div>

	<!-- League Selector & Endpoint -->
	<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
		<div>
			<label class="label-text text-sm text-gray-500 mb-2 block">League / Division</label>
			<select bind:value={selectedLeague} class="select select-bordered bg-espn-dark/80 border-gray-700 w-full max-w-md">
				{#if !selectedLeague}
					<option value="">— Select a league —</option>
				{/if}
				{#each leagues as league}
					<option value={league.slug}>{league.name}</option>
				{/each}
			</select>

			<label class="label-text text-sm text-gray-500 mt-4 mb-2 block">Endpoint</label>
			<select
				bind:value={selectedEndpoint}
				class="select select-bordered bg-espn-dark/80 border-gray-700 w-full max-w-md"
				disabled={!selectedLeague}
			>
				{#each getAvailableEndpoints() as ep}
					<option value={ep}>{ep}</option>
				{/each}
			</select>

			<!-- Suggested Queries -->
			<div class="mt-4">
				<label class="label-text text-sm text-gray-500 mb-2 block">Try These</label>
				<div class="flex flex-wrap gap-2">
					{#each SUGGESTED_QUERIES as q}
						<button
							class="btn btn-sm btn-outline border-gray-700 hover:border-espn-red hover:text-espn-red text-xs"
							onclick={() => loadSuggested(q)}
						>
							{q.label}
						</button>
					{/each}
				</div>
			</div>

			<!-- Custom Params -->
			<div class="mt-4">
				<label class="label-text text-sm text-gray-500 mb-2 block flex justify-between items-center">
					Custom Parameters
					<button class="btn btn-xs btn-ghost text-gray-500" onclick={clearFilters}>Clear All</button>
				</label>
				<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
					<div>
						<label class="text-xs text-gray-600 mb-1 block">dates (YYYYMMDD)</label>
						<input
							type="text"
							class="param-input"
							placeholder="e.g. 20241215"
							value={customParams.dates || ''}
							oninput={(e) => { customParams.dates = e.target.value; debouncedExecute.fn(); }}
						/>
					</div>
					<div>
						<label class="text-xs text-gray-600 mb-1 block">limit</label>
						<input
							type="number"
							class="param-input"
							placeholder="e.g. 25"
							value={customParams.limit || ''}
							oninput={(e) => { customParams.limit = e.target.value; debouncedExecute.fn(); }}
						/>
					</div>
					<div>
						<label class="text-xs text-gray-600 mb-1 block">page</label>
						<input
							type="number"
							class="param-input"
							placeholder="e.g. 1"
							value={customParams.page || ''}
							oninput={(e) => { customParams.page = e.target.value; debouncedExecute.fn(); }}
						/>
					</div>
					<div>
						<label class="text-xs text-gray-600 mb-1 block">season / seasonYear</label>
						<input
							type="number"
							class="param-input"
							placeholder="e.g. 2024"
							value={customParams.season || customParams.seasonYear || ''}
							oninput={(e) => { customParams.season = e.target.value; debouncedExecute.fn(); }}
						/>
					</div>
				</div>
			</div>

			<!-- Current URL -->
			<div class="mt-4">
				<label class="label-text text-xs text-gray-600 mb-1 block">Request URL</label>
				<code class="text-xs bg-black/30 p-2 rounded w-full overflow-x-auto block text-green-400 break-all">
					{buildUrl()}
				</code>
			</div>
		</div>

		<!-- Response Viewer -->
		<div class="lg:col-span-1">
			{#if isLoading}
				<div class="card bg-espn-dark/60 border border-gray-800 text-center py-12">
					<p class="text-espn-red loading-pulse text-lg">⏳ Loading...</p>
				</div>
			{:else if responseError}
				<div class="card bg-red-900/30 border border-red-800 text-center py-12">
					<p class="text-red-400 text-lg mb-2">❌ Request Failed</p>
					<code class="text-sm text-gray-500 break-all">{responseError}</code>
				</div>
			{:else if responseRaw}
				<div class="card bg-espn-dark/60 border border-gray-800">
					<div class="card-body p-3">
						<div class="flex gap-2 mb-3 border-b border-gray-700 pb-2">
							<button
								class={[previewMode === 'json' ? 'text-espn-red' : 'text-gray-500 hover:text-gray-300'].join(' ')}
								onclick={() => setPreview('json')}
							>
								JSON
							</button>
							{#if parsedScoreboard?.length}
								<button
									class={[previewMode === 'visual' ? 'text-espn-red' : 'text-gray-500 hover:text-gray-300'].join(' ')}
									onclick={() => setPreview('visual')}
								>
									Scoreboard Preview
								</button>
							{/if}
							{#if parsedStandings?.length}
								<button
									class={[previewMode === 'standings' ? 'text-espn-red' : 'text-gray-500 hover:text-gray-300'].join(' ')}
									onclick={() => setPreview('standings')}
								>
									Standings Preview
								</button>
							{/if}
						</div>

						<!-- JSON View -->
						{#if previewMode !== 'visual' && previewMode !== 'standings'}
							<pre class="bg-black/40 p-3 rounded text-xs overflow-auto max-h-[500px] text-gray-300 whitespace-pre-wrap break-all">
								{(typeof responseRaw === 'object' ? JSON.stringify(responseRaw, null, 2) : String(responseRaw))}
							</pre>
						{/if}

						<!-- Scoreboard Preview -->
						{#if previewMode === 'visual' && parsedScoreboard?.length}
							<div class="space-y-3">
								<h3 class="text-sm font-semibold text-gray-400 mb-2">Live Scoreboard</h3>
								{#each parsedScoreboard as event}
									{#if event.competitions?.[0]?.competitors}
										{#each event.competitions[0].competitors as competitor, i}
											<div class="flex items-center gap-3 py-2 border-b border-gray-800 last:border-0">
												{#if competitor.team && getTeamLogo(competitor.team)}
													<img src={getTeamLogo(competitor.team)!} alt={getTeamName(competitor.team)} class="w-8 h-8 object-contain" loading="lazy"/>
												{/if}
												<div class="flex-1">
													<p class="font-semibold text-sm">{getTeamName(competitor.team)}</p>
													<p class="text-xs text-gray-500">{competitor.score ?? 'N/A'}</p>
												</div>
											</div>
										{/each}
									{/if}
								{/each}
							</div>
						{/if}

						<!-- Standings Preview -->
						{#if previewMode === 'standings' && parsedStandings?.length}
							<div class="space-y-4">
								<h3 class="text-sm font-semibold text-gray-400 mb-2">Standings</h3>
								{#each parsedStandings as group}
									<div class="bg-espn-dark/80 rounded p-3 border border-gray-700">
										<h4 class="font-semibold text-sm text-espn-red mb-2">{group.group?.name || group.name}</h4>
										{#each group.entries as entry, i}
											<div class="flex items-center justify-between py-1.5 border-b border-gray-800 last:border-0">
												<div class="flex items-center gap-2 flex-1">
													<span class="text-xs font-mono text-gray-500 w-6">{i + 1}.</span>
													{#if entry.team?.logos?.[0]?.href}
														<img src={entry.team.logos[0].href} alt="" class="w-5 h-5 object-contain"/>
													{/if}
													<span class="text-sm">{getTeamName(entry.team)}</span>
												</div>
												<div class="flex items-center gap-2">
													{#each entry.stats || [] as stat, j}
														{#if stat && typeof stat === 'string' && j < 3}
															<span class="text-xs bg-espn-dark px-2 py-0.5 rounded text-gray-400">{stat}</span>
														{/if}
													{/each}
												</div>
											</div>
										{/each}
									</div>
								{/each}
							</div>
						{/if}
					</div>
				</div>
			{:else}
				<div class="card bg-espn-dark/60 border border-gray-800 text-center py-12">
					<p class="text-gray-500 mb-4">Select a sport and league to explore data.</p>
					<code class="text-xs bg-black/30 p-3 rounded block text-green-400 break-all max-w-md mx-auto">
						{ESPN.SITE_V2}/sports/{selectedSport}/{selectedLeague || '?'}/scoreboard
					</code>
				</div>
			{/if}
		</div>
	</div>
</div>
