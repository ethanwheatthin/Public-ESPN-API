/**
 * Sport → league → endpoint mappings for the dashboard.
 * League slugs come from docs/data/leagues.json (Core API discovery, 17 sports / 360 leagues).
 */
import leagueSlugs from './leagues.generated.json';

export const ESPN = {
	SITE_V2: 'https://site.api.espn.com/apis/site/v2',
	/** Standings live here — /apis/site/v2/.../standings returns a stub. */
	APIS_V2: 'https://site.api.espn.com/apis/v2',
	CORE_V2: 'https://sports.core.api.espn.com/v2',
	CORE_V3: 'https://sports.core.api.espn.com/v3',
	WEB_API: 'https://site.web.api.espn.com',
	NOW: 'https://now.core.api.espn.com/v1/sports/news',
	CDN: 'https://cdn.espn.com/core'
} as const;

export interface League {
	name: string;
	slug: string;
}

export const SPORT_INFO: Record<string, { name: string; icon: string }> = {
	football: { name: 'Football', icon: '🏈' },
	basketball: { name: 'Basketball', icon: '🏀' },
	baseball: { name: 'Baseball', icon: '⚾' },
	hockey: { name: 'Hockey', icon: '🏒' },
	soccer: { name: 'Soccer', icon: '⚽' },
	golf: { name: 'Golf', icon: '⛳' },
	tennis: { name: 'Tennis', icon: '🎾' },
	racing: { name: 'Racing', icon: '🏎️' },
	mma: { name: 'MMA', icon: '🥊' },
	rugby: { name: 'Rugby', icon: '🏉' },
	'rugby-league': { name: 'Rugby League', icon: '🏉' },
	lacrosse: { name: 'Lacrosse', icon: '🥍' },
	volleyball: { name: 'Volleyball', icon: '🏐' },
	'field-hockey': { name: 'Field Hockey', icon: '🏑' },
	'australian-football': { name: 'Aussie Rules', icon: '🏉' },
	'water-polo': { name: 'Water Polo', icon: '🤽' },
	cricket: { name: 'Cricket', icon: '🏏' }
};

/** Friendly names for common leagues; everything else falls back to a prettified slug. */
const LEAGUE_NAMES: Record<string, string> = {
	nfl: 'NFL',
	'college-football': 'College Football',
	cfl: 'CFL',
	ufl: 'UFL',
	xfl: 'XFL',
	nba: 'NBA',
	wnba: 'WNBA',
	'mens-college-basketball': "NCAA Men's",
	'womens-college-basketball': "NCAA Women's",
	'nba-development': 'G League',
	nbl: 'NBL',
	fiba: 'FIBA',
	mlb: 'MLB',
	'college-baseball': 'College Baseball',
	'college-softball': 'College Softball',
	nhl: 'NHL',
	pwhl: 'PWHL',
	'mens-college-hockey': "NCAA Men's Hockey",
	'womens-college-hockey': "NCAA Women's Hockey",
	'eng.1': 'Premier League',
	'esp.1': 'La Liga',
	'ger.1': 'Bundesliga',
	'ita.1': 'Serie A',
	'fra.1': 'Ligue 1',
	'usa.1': 'MLS',
	'usa.nwsl': 'NWSL',
	'mex.1': 'Liga MX',
	'uefa.champions': 'Champions League',
	'uefa.europa': 'Europa League',
	'fifa.world': 'FIFA World Cup',
	pga: 'PGA Tour',
	lpga: 'LPGA',
	eur: 'DP World Tour',
	liv: 'LIV Golf',
	f1: 'Formula 1',
	irl: 'IndyCar',
	'nascar-premier': 'NASCAR Cup',
	atp: 'ATP',
	wta: 'WTA',
	ufc: 'UFC',
	afl: 'AFL',
	pll: 'PLL',
	nll: 'NLL'
};

/** Leagues shown first in pickers. */
const FEATURED = Object.keys(LEAGUE_NAMES);

function prettify(slug: string): string {
	return slug
		.replace(/[.\-_]/g, ' ')
		.replace(/\b\w/g, (c) => c.toUpperCase());
}

export const SPORTS_LEAGUES: Record<string, League[]> = Object.fromEntries(
	Object.entries(leagueSlugs as Record<string, string[]>).map(([sport, slugs]) => {
		const sorted = [...slugs].sort((a, b) => {
			const fa = FEATURED.indexOf(a);
			const fb = FEATURED.indexOf(b);
			if (fa !== -1 || fb !== -1) return (fa === -1 ? 999 : fa) - (fb === -1 ? 999 : fb);
			return a.localeCompare(b);
		});
		return [sport, sorted.map((slug) => ({ slug, name: LEAGUE_NAMES[slug] ?? prettify(slug) }))];
	})
);

export function leagueName(slug: string): string {
	return LEAGUE_NAMES[slug] ?? prettify(slug);
}

/** Sports in display order, those with leagues first. */
export const SPORTS = Object.keys(SPORT_INFO).filter((s) => (SPORTS_LEAGUES[s]?.length ?? 0) > 0);

// ---------------------------------------------------------------------------
// Explorer endpoint catalog
// ---------------------------------------------------------------------------

export interface ParamDef {
	name: string;
	hint: string;
	required?: boolean;
	type?: 'text' | 'number' | 'date';
}

export type PreviewKind = 'scoreboard' | 'standings' | 'leaders' | 'news' | 'teams';

export interface EndpointDef {
	id: string;
	label: string;
	description: string;
	/** Build the request URL (without query params). */
	url: (sport: string, league: string) => string;
	params: ParamDef[];
	/** Restrict to these sports; omitted = all. */
	sports?: string[];
	preview?: PreviewKind;
}

const TEAM_SPORTS = ['football', 'basketball', 'baseball', 'hockey', 'soccer', 'rugby', 'lacrosse', 'volleyball', 'australian-football', 'rugby-league', 'field-hockey', 'water-polo'];
const BIG_FOUR = ['football', 'basketball', 'baseball', 'hockey'];

export const ENDPOINTS: EndpointDef[] = [
	{
		id: 'scoreboard',
		label: 'Scoreboard',
		description: 'Games for a date (default: today) with scores, status and linescores.',
		url: (s, l) => `${ESPN.SITE_V2}/sports/${s}/${l}/scoreboard`,
		params: [
			{ name: 'dates', hint: 'YYYYMMDD or YYYYMMDD-YYYYMMDD' },
			{ name: 'week', hint: 'e.g. 14 (football)', type: 'number' },
			{ name: 'seasontype', hint: '1=pre 2=regular 3=post', type: 'number' },
			{ name: 'groups', hint: 'conference id (college)' },
			{ name: 'limit', hint: 'e.g. 100', type: 'number' }
		],
		preview: 'scoreboard'
	},
	{
		id: 'standings',
		label: 'Standings',
		description: 'League standings by conference/division (uses /apis/v2/).',
		url: (s, l) => `${ESPN.APIS_V2}/sports/${s}/${l}/standings`,
		params: [
			{ name: 'season', hint: 'e.g. 2025', type: 'number' },
			{ name: 'level', hint: '1=league 2=conference 3=division', type: 'number' }
		],
		sports: TEAM_SPORTS,
		preview: 'standings'
	},
	{
		id: 'teams',
		label: 'Teams',
		description: 'All teams in the league with logos and colors.',
		url: (s, l) => `${ESPN.SITE_V2}/sports/${s}/${l}/teams`,
		params: [{ name: 'limit', hint: 'e.g. 500', type: 'number' }],
		sports: TEAM_SPORTS,
		preview: 'teams'
	},
	{
		id: 'news',
		label: 'News',
		description: 'Latest league news articles.',
		url: (s, l) => `${ESPN.SITE_V2}/sports/${s}/${l}/news`,
		params: [{ name: 'limit', hint: 'e.g. 25', type: 'number' }],
		preview: 'news'
	},
	{
		id: 'byathlete',
		label: 'Stat Leaders (by athlete)',
		description: 'Leaderboard across all athletes (site.web.api).',
		url: (s, l) => `${ESPN.WEB_API}/apis/common/v3/sports/${s}/${l}/statistics/byathlete`,
		params: [
			{ name: 'category', hint: 'e.g. batting, offense' },
			{ name: 'sort', hint: 'e.g. batting.homeRuns:desc' },
			{ name: 'season', hint: 'e.g. 2025', type: 'number' },
			{ name: 'limit', hint: 'e.g. 50', type: 'number' }
		],
		sports: BIG_FOUR,
		preview: 'leaders'
	},
	{
		id: 'injuries',
		label: 'Injuries',
		description: 'League-wide injury report.',
		url: (s, l) => `${ESPN.SITE_V2}/sports/${s}/${l}/injuries`,
		params: [],
		sports: BIG_FOUR
	},
	{
		id: 'transactions',
		label: 'Transactions',
		description: 'Signings, trades and roster moves.',
		url: (s, l) => `${ESPN.SITE_V2}/sports/${s}/${l}/transactions`,
		params: [{ name: 'limit', hint: 'e.g. 50', type: 'number' }],
		sports: BIG_FOUR
	},
	{
		id: 'rankings',
		label: 'Rankings',
		description: 'Polls and rankings (college sports, tennis, golf).',
		url: (s, l) => `${ESPN.SITE_V2}/sports/${s}/${l}/rankings`,
		params: [{ name: 'season', hint: 'e.g. 2025', type: 'number' }]
	},
	{
		id: 'groups',
		label: 'Groups / Conferences',
		description: 'Conference and division structure.',
		url: (s, l) => `${ESPN.SITE_V2}/sports/${s}/${l}/groups`,
		params: [],
		sports: TEAM_SPORTS
	},
	{
		id: 'summary',
		label: 'Game Summary',
		description: 'Boxscore, leaders and plays for one event.',
		url: (s, l) => `${ESPN.SITE_V2}/sports/${s}/${l}/summary`,
		params: [{ name: 'event', hint: 'event id from scoreboard', required: true }]
	},
	{
		id: 'core-league',
		label: 'League (Core v2)',
		description: 'Core API league object with $ref links.',
		url: (s, l) => `${ESPN.CORE_V2}/sports/${s}/leagues/${l}`,
		params: []
	}
];

export function endpointsFor(sport: string): EndpointDef[] {
	return ENDPOINTS.filter((e) => !e.sports || e.sports.includes(sport));
}

export interface SuggestedQuery {
	label: string;
	sport: string;
	league: string;
	endpoint: string;
	params?: Record<string, string>;
}

export const SUGGESTED_QUERIES: SuggestedQuery[] = [
	{ label: 'NFL Scoreboard Today', sport: 'football', league: 'nfl', endpoint: 'scoreboard' },
	{ label: 'NBA Standings', sport: 'basketball', league: 'nba', endpoint: 'standings' },
	{ label: 'MLB Home Run Leaders', sport: 'baseball', league: 'mlb', endpoint: 'byathlete', params: { category: 'batting', sort: 'batting.homeRuns:desc' } },
	{ label: 'NHL Injury Report', sport: 'hockey', league: 'nhl', endpoint: 'injuries' },
	{ label: 'Premier League Table', sport: 'soccer', league: 'eng.1', endpoint: 'standings' },
	{ label: 'College Football Rankings', sport: 'football', league: 'college-football', endpoint: 'rankings' }
];

// ---------------------------------------------------------------------------
// CDN assets
// ---------------------------------------------------------------------------

export const CDN_ASSETS = {
	teamLogo: (league: string, abbrev: string) => `https://a.espncdn.com/i/teamlogos/${league}/500/${abbrev.toLowerCase()}.png`,
	headshot: (league: string, athleteId: string | number) => `https://a.espncdn.com/i/headshots/${league}/players/full/${athleteId}.png`
};
