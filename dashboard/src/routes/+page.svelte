<script lang="ts">
	const demos = [
		{
			path: '/explorer',
			title: 'Live Explorer',
			desc: 'Browse ESPN API endpoints, tweak params, see raw JSON or visual preview.',
			icon: '🔍',
			color: 'bg-blue-600'
		},
		{
			path: '/dashboard/scores',
			title: 'Live Scores',
			desc: 'Real-time scoreboard with team logos, scores, period-by-period breakdown.',
			icon: '🏈',
			color: 'bg-red-600'
		},
		{
			path: '/dashboard/standings',
			title: 'Standings',
			desc: 'Conference/division standings with visual progress bars and team comparison.',
			icon: '🏆',
			color: 'bg-green-600'
		},
		{
			path: '/dashboard/stats',
			title: 'Player Stats',
			desc: 'Leaderboards, athlete comparisons, and interactive stat charts.',
			icon: '📊',
			color: 'bg-yellow-600'
		},
		{
			path: '/news',
			title: 'News Feed',
			desc: 'Live ESPN news articles filtered by sport.',
			icon: '📰',
			color: 'bg-purple-600'
		}
	];

	const stats = [
		{ label: 'Sports Covered', value: '17+' },
		{ label: 'Leagues Mapped', value: '360+' },
		{ label: 'Endpoint Patterns', value: '510+' },
		{ label: 'Data Sources', value: '8 domains' }
	];

	const supportedSports = [
		{name: 'Football', leagues: ['NFL', 'College Football', 'CFL'], icon: '🏈'},
		{name: 'Basketball', leagues: ['NBA', 'WNBA', 'NCAA', 'NBL'], icon: '🏀'},
		{name: 'Baseball', leagues: ['MLB', 'NCAA Baseball', 'WBC'], icon: '⚾'},
		{name: 'Hockey', leagues: ['NHL', 'NCAA Hockey'], icon: '🏒'},
		{name: 'Soccer', leagues: ['EPL', 'La Liga', 'Serie A', 'MLS', 'UCL'], icon: '⚽'},
		{name: 'Tennis', leagues: ['ATP', 'WTA'], icon: '🎾'},
		{name: 'Golf', leagues: ['PGA', 'LPGA', 'DP World Tour'], icon: '⛳'},
		{name: 'Racing', leagues: ['F1', 'IndyCar', 'NASCAR'], icon: '🏎️'}
	];
</script>

<div class="container mx-auto px-4 py-8 max-w-6xl">
	<!-- Hero -->
	<div class="text-center mb-12 py-10">
		<h1 class="text-5xl font-bold text-white mb-4">
			<span class="text-espn-red">⚡</span> ESPN Data Dashboard
		</h1>
		<p class="text-lg text-gray-400 max-w-2xl mx-auto">
			Explore sports data from ESPN's public APIs. Browse endpoints, visualize scores, 
			compare athletes — all powered by the <a href="https://github.com/ethanwheatthin/Public-ESPN-API" target="_blank" class="text-espn-red hover:underline">Public-ESPN-API</a> project.
		</p>
	</div>

	<!-- Quick Stats -->
	<div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
		{#each stats as stat}
			<div class="card bg-espn-dark/60 border border-gray-800 text-center">
				<div class="card-body items-center py-4">
					<p class="text-3xl font-bold text-espn-red">{stat.value}</p>
					<p class="text-sm text-gray-500">{stat.label}</p>
				</div>
			</div>
		{/each}
	</div>

	<!-- Demos Grid -->
	<h2 class="text-2xl font-bold mb-6">Demo Applications</h2>
	<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
		{#each demos as demo}
			<a href={demo.path} class="card bg-espn-dark/60 border border-gray-800 hover:border-espn-red/50 transition-all duration-300 group">
				<div class="card-body">
					<div class="flex items-center gap-3 mb-2">
						<span class="text-3xl">{demo.icon}</span>
						<h3 class="card-title text-white group-hover:text-espn-red transition-colors">{demo.title}</h3>
					</div>
					<p class="text-gray-400 text-sm">{demo.desc}</p>
				</div>
			</a>
		{/each}
	</div>

	<!-- Supported Sports -->
	<h2 class="text-2xl font-bold mb-6">Supported Sports & Leagues</h2>
	<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
		{#each supportedSports as sport}
			<div class="card bg-espn-dark/40 border border-gray-800">
				<div class="card-body py-3 px-4">
					<h3 class="font-bold flex items-center gap-2">
						<span>{sport.icon}</span> {sport.name}
					</h3>
					<ul class="text-xs text-gray-500 list-disc list-inside">
						{#each sport.leagues as league}
							<li>{league}</li>
						{/each}
					</ul>
				</div>
			</div>
		{/each}
	</div>

	<!-- Getting Started -->
	<div class="card bg-espn-dark/60 border border-gray-800">
		<div class="card-body py-6">
			<h2 class="card-title text-white mb-3">Quick Start (Local Development)</h2>
			<pre class="bg-black/40 p-4 rounded-lg text-sm text-green-400 overflow-x-auto"><code>cd dashboard
npm install
npm run dev   # http://localhost:5173</code></pre>
			<p class="text-sm text-gray-500 mt-2">Or with Docker:</p>
			<pre class="bg-black/40 p-4 rounded-lg text-sm text-green-400 overflow-x-auto mt-2"><code>docker-compose up --build   # http://localhost:8080</code></pre>
		</div>
	</div>
</div>
