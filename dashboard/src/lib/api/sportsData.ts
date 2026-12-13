/**
 * ESPN response types (only the fields the dashboard reads) and normalizers that turn
 * raw responses into flat view models. Normalizers are defensive: ESPN shapes vary by sport.
 */

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
const num = (v: unknown): number | null => {
	const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
	return Number.isFinite(n) ? n : null;
};

// ---------------------------------------------------------------------------
// Raw response shapes (partial)
// ---------------------------------------------------------------------------

export interface ESPNLogo {
	href: string;
	width?: number;
	height?: number;
}

export interface ESPNTeam {
	id: string;
	abbreviation?: string;
	displayName?: string;
	shortDisplayName?: string;
	name?: string;
	color?: string;
	alternateColor?: string;
	logo?: string;
	logos?: ESPNLogo[];
}

export interface ESPNCompetitor {
	id: string;
	homeAway: 'home' | 'away';
	team?: ESPNTeam;
	athlete?: { displayName?: string; flag?: { href?: string } };
	score?: string | { displayValue?: string };
	winner?: boolean;
	records?: { name?: string; summary?: string }[];
	linescores?: { value?: number; displayValue?: string }[];
}

export interface ESPNStatus {
	displayClock?: string;
	period?: number;
	type?: { state?: 'pre' | 'in' | 'post'; completed?: boolean; detail?: string; shortDetail?: string; description?: string };
}

export interface ESPNEvent {
	id: string;
	date: string;
	name: string;
	shortName?: string;
	status?: ESPNStatus;
	competitions?: {
		id: string;
		competitors?: ESPNCompetitor[];
		venue?: { fullName?: string };
		broadcasts?: { names?: string[]; media?: { shortName?: string } }[];
		status?: ESPNStatus;
	}[];
	links?: { href?: string; rel?: string[] }[];
}

export interface ESPNScoreboard {
	leagues?: { name?: string; abbreviation?: string; season?: { year?: number } }[];
	events?: ESPNEvent[];
}

export interface ESPNNewsArticle {
	headline?: string;
	description?: string;
	published?: string;
	images?: { url?: string; caption?: string }[];
	links?: { web?: { href?: string } };
	categories?: { type?: string; description?: string }[];
	premium?: boolean;
}

// ---------------------------------------------------------------------------
// Scoreboard
// ---------------------------------------------------------------------------

export interface TeamSide {
	id: string;
	abbrev: string;
	name: string;
	shortName: string;
	logo?: string;
	color?: string;
	score: number | null;
	scoreDisplay: string;
	record?: string;
	winner: boolean;
	linescores: number[];
}

export interface GameView {
	id: string;
	name: string;
	shortName: string;
	date: string;
	state: 'pre' | 'in' | 'post';
	detail: string;
	home: TeamSide;
	away: TeamSide;
	venue?: string;
	broadcast?: string;
	link?: string;
}

function teamLogo(t: Obj | undefined): string | undefined {
	if (!t) return undefined;
	if (typeof t.logo === 'string' && t.logo) return t.logo;
	const logos = arr(t.logos) as ESPNLogo[];
	return logos[0]?.href;
}

function toSide(c: Obj | undefined): TeamSide {
	const team = (isObj(c?.team) ? c!.team : isObj(c?.athlete) ? c!.athlete : {}) as Obj;
	const rawScore = isObj(c?.score) ? (c!.score as Obj).displayValue : c?.score;
	const records = arr(c?.records) as Obj[];
	const athleteFlag = isObj(team.flag) ? str((team.flag as Obj).href) : undefined;
	return {
		id: str(team.id ?? c?.id),
		abbrev: str(team.abbreviation) || str(team.shortName) || str(team.displayName).slice(0, 3).toUpperCase(),
		name: str(team.displayName) || str(team.name) || 'TBD',
		shortName: str(team.shortDisplayName) || str(team.name) || str(team.displayName) || 'TBD',
		logo: teamLogo(team) ?? (athleteFlag || undefined),
		color: str(team.color) || undefined,
		score: num(rawScore),
		scoreDisplay: str(rawScore),
		record: str(records.find((r) => r.name === 'overall' || r.type === 'total')?.summary ?? records[0]?.summary) || undefined,
		winner: c?.winner === true,
		linescores: (arr(c?.linescores) as Obj[]).map((l) => num(l.value) ?? num(l.displayValue) ?? 0)
	};
}

export function parseScoreboard(data: unknown): GameView[] {
	if (!isObj(data)) return [];
	return (arr(data.events) as Obj[])
		.map((e) => {
			const comp = (arr(e.competitions)[0] ?? {}) as Obj;
			const competitors = arr(comp.competitors) as Obj[];
			const home = competitors.find((c) => c.homeAway === 'home') ?? competitors[0];
			const away = competitors.find((c) => c.homeAway === 'away') ?? competitors[1];
			const status = (isObj(e.status) ? e.status : isObj(comp.status) ? comp.status : {}) as Obj;
			const type = (isObj(status.type) ? status.type : {}) as Obj;
			const state = (['pre', 'in', 'post'].includes(str(type.state)) ? type.state : 'pre') as GameView['state'];
			const broadcasts = arr(comp.broadcasts) as Obj[];
			const bName = broadcasts.map((b) => str(arr(b.names)[0]) || str(isObj(b.media) ? b.media.shortName : '')).filter(Boolean);
			const link = (arr(e.links) as Obj[]).find((l) => arr(l.rel).includes('summary'))?.href ?? (arr(e.links) as Obj[])[0]?.href;
			return {
				id: str(e.id),
				name: str(e.name),
				shortName: str(e.shortName) || str(e.name),
				date: str(e.date),
				state,
				detail: str(type.shortDetail) || str(type.detail) || str(type.description),
				home: toSide(home),
				away: toSide(away),
				venue: isObj(comp.venue) ? str(comp.venue.fullName) || undefined : undefined,
				broadcast: bName.join(', ') || undefined,
				link: str(link) || undefined
			} satisfies GameView;
		})
		.filter((g) => g.id);
}

// ---------------------------------------------------------------------------
// Standings
// ---------------------------------------------------------------------------

export interface StatCell {
	value: number | null;
	display: string;
	label: string;
}

export interface StandingRow {
	teamId: string;
	name: string;
	abbrev: string;
	logo?: string;
	stats: Record<string, StatCell>;
	note?: { color: string; description: string };
}

export interface StandingsGroup {
	name: string;
	abbrev?: string;
	rows: StandingRow[];
}

function parseRow(entry: Obj): StandingRow {
	const team = (isObj(entry.team) ? entry.team : {}) as Obj;
	const stats: Record<string, StatCell> = {};
	for (const s of arr(entry.stats) as Obj[]) {
		const key = str(s.name) || str(s.type) || str(s.abbreviation);
		if (!key || key in stats) continue;
		stats[key] = {
			value: num(s.value),
			display: str(s.displayValue) || str(s.summary) || (num(s.value)?.toString() ?? ''),
			label: str(s.abbreviation) || str(s.shortDisplayName) || str(s.displayName) || key
		};
	}
	const note = isObj(entry.note) ? { color: str(entry.note.color), description: str(entry.note.description) } : undefined;
	return {
		teamId: str(team.id),
		name: str(team.displayName) || str(team.name) || 'Unknown',
		abbrev: str(team.abbreviation),
		logo: teamLogo(team),
		stats,
		note
	};
}

/** ESPN returns entries unordered: rank by playoff seed when given, else win %, else points. */
function sortStandings(rows: StandingRow[]): StandingRow[] {
	const seed = (r: StandingRow) => r.stats.playoffSeed?.value ?? null;
	if (rows.every((r) => seed(r) != null && seed(r)! > 0)) return [...rows].sort((a, b) => seed(a)! - seed(b)!);
	return [...rows].sort(
		(a, b) =>
			(winPct(b) ?? -1) - (winPct(a) ?? -1) ||
			(b.stats.points?.value ?? 0) - (a.stats.points?.value ?? 0)
	);
}

/** Walk `children` recursively and return every node that has standings entries. */
export function parseStandings(data: unknown): StandingsGroup[] {
	const out: StandingsGroup[] = [];
	const walk = (node: unknown, fallbackName: string) => {
		if (!isObj(node)) return;
		const st = isObj(node.standings) ? node.standings : undefined;
		const entries = arr(st?.entries) as Obj[];
		if (entries.length) {
			out.push({
				name: str(node.name) || str(node.abbreviation) || fallbackName,
				abbrev: str(node.abbreviation) || undefined,
				rows: sortStandings(entries.map(parseRow))
			});
		}
		for (const child of arr(node.children)) walk(child, str(node.name) || fallbackName);
	};
	walk(data, 'League');
	return out;
}

/** Win percentage as 0..1 from whatever stats exist. */
export function winPct(row: StandingRow): number | null {
	const wp = row.stats.winPercent?.value ?? row.stats.winpercent?.value;
	if (wp != null) return wp > 1 ? wp / 100 : wp;
	const w = row.stats.wins?.value;
	const l = row.stats.losses?.value;
	const t = row.stats.ties?.value ?? row.stats.otLosses?.value ?? 0;
	if (w != null && l != null && w + l + (t ?? 0) > 0) return w / (w + l + (t ?? 0));
	return null;
}

/** Order of the stat columns we show when present. */
export const STANDING_COLUMNS = [
	'wins',
	'losses',
	'ties',
	'otLosses',
	'winPercent',
	'gamesBehind',
	'points',
	'gamesPlayed',
	'pointsFor',
	'pointsAgainst',
	'pointDifferential',
	'differential',
	'streak'
];

// ---------------------------------------------------------------------------
// Stat leaders (statistics/byathlete)
// ---------------------------------------------------------------------------

export interface StatDef {
	key: string; // "category.name"
	name: string;
	label: string;
	displayName: string;
	category: string;
}

export interface AthleteStats {
	id: string;
	name: string;
	team: string;
	position: string;
	headshot?: string;
	stats: Record<string, { value: number | null; display: string }>;
}

export interface LeaderBoard {
	stats: StatDef[];
	athletes: AthleteStats[];
	pages?: number;
}

/**
 * Handles both shapes ESPN returns:
 *  - top-level `categories[{name, names[], labels[], displayNames[]}]` + `athletes[].categories[{name, values[], totals[]}]`
 *  - simplified `athletes[].statistics[{name, displayValue}]`
 */
export function parseByAthlete(data: unknown): LeaderBoard {
	if (!isObj(data)) return { stats: [], athletes: [] };
	const stats: StatDef[] = [];
	for (const cat of arr(data.categories) as Obj[]) {
		const cName = str(cat.name);
		const names = arr(cat.names).map(str);
		const labels = arr(cat.labels).map(str);
		const displayNames = arr(cat.displayNames).map(str);
		names.forEach((n, i) =>
			stats.push({ key: `${cName}.${n}`, name: n, label: labels[i] || n, displayName: displayNames[i] || labels[i] || n, category: cName })
		);
	}
	const known = new Set(stats.map((s) => s.key));

	const athletes = (arr(data.athletes) as Obj[]).map((row) => {
		const a = (isObj(row.athlete) ? row.athlete : {}) as Obj;
		const out: AthleteStats['stats'] = {};
		for (const cat of arr(row.categories) as Obj[]) {
			const cName = str(cat.name);
			const def = stats.filter((s) => s.category === cName);
			const values = arr(cat.values);
			const totals = arr(cat.totals);
			def.forEach((s, i) => (out[s.key] = { value: num(values[i]), display: str(totals[i]) || str(values[i]) }));
		}
		for (const s of arr(row.statistics) as Obj[]) {
			const key = `general.${str(s.name)}`;
			out[key] = { value: num(s.value ?? s.displayValue), display: str(s.displayValue) };
			if (!known.has(key)) {
				known.add(key);
				stats.push({ key, name: str(s.name), label: str(s.abbreviation) || str(s.name), displayName: str(s.displayName) || str(s.name), category: 'general' });
			}
		}
		const team = isObj(a.team) ? a.team : undefined;
		return {
			id: str(a.id),
			name: str(a.displayName) || str(a.fullName) || 'Unknown',
			team: str(a.teamShortName) || str(team?.abbreviation) || str(a.teamName),
			position: isObj(a.position) ? str(a.position.abbreviation) : '',
			headshot: isObj(a.headshot) ? str(a.headshot.href) || undefined : undefined,
			stats: out
		} satisfies AthleteStats;
	});

	const pagination = isObj(data.pagination) ? data.pagination : undefined;
	return { stats, athletes: athletes.filter((a) => a.id), pages: num(pagination?.pages) ?? undefined };
}

// ---------------------------------------------------------------------------
// News (site v2 `articles[]` or Now API `feed[]`)
// ---------------------------------------------------------------------------

export interface NewsItem {
	id: string;
	headline: string;
	description: string;
	published: string;
	image?: string;
	link?: string;
	tags: string[];
	premium: boolean;
}

export function parseNews(data: unknown): NewsItem[] {
	if (!isObj(data)) return [];
	// site v2 → articles[]; Now API → headlines[] (older docs say feed[])
	const list = [data.articles, data.headlines, data.feed, data.items].map(arr).find((l) => l.length) as Obj[] | undefined ?? [];
	return list
		.map((a, i) => {
			const links = isObj(a.links) ? a.links : {};
			const web = isObj((links as Obj).web) ? ((links as Obj).web as Obj) : {};
			const img = (arr(a.images) as Obj[])[0];
			const cats = arr(a.categories) as Obj[];
			const tags = cats
				.filter((c) => c.type === 'league' || c.type === 'team')
				.map((c) => str(c.description))
				.filter(Boolean)
				.slice(0, 3);
			return {
				id: str(a.id) || str(a.nowId) || str(a.dataSourceIdentifier) || `${i}`,
				headline: str(a.headline) || str(a.title),
				description: str(a.description),
				published: str(a.published) || str(a.lastModified),
				image: str(img?.url) || undefined,
				link: str(web.href) || undefined,
				tags,
				premium: a.premium === true
			};
		})
		.filter((n) => n.headline);
}

// ---------------------------------------------------------------------------
// Teams
// ---------------------------------------------------------------------------

export interface TeamView {
	id: string;
	name: string;
	abbrev: string;
	logo?: string;
	color?: string;
}

export function parseTeams(data: unknown): TeamView[] {
	if (!isObj(data)) return [];
	const sport = arr(data.sports)[0] as Obj | undefined;
	const league = arr(sport?.leagues)[0] as Obj | undefined;
	return (arr(league?.teams) as Obj[]).map((w) => {
		const t = (isObj(w.team) ? w.team : w) as Obj;
		return { id: str(t.id), name: str(t.displayName), abbrev: str(t.abbreviation), logo: teamLogo(t), color: str(t.color) || undefined };
	});
}

/** Which previews a raw response supports. */
export function detectPreviews(data: unknown): ('scoreboard' | 'standings' | 'leaders' | 'news' | 'teams')[] {
	const kinds: ('scoreboard' | 'standings' | 'leaders' | 'news' | 'teams')[] = [];
	if (!isObj(data)) return kinds;
	if (arr(data.events).length) kinds.push('scoreboard');
	if (parseStandings(data).length) kinds.push('standings');
	if (arr(data.athletes).length && (arr(data.categories).length || isObj(arr(data.athletes)[0]))) {
		if (parseByAthlete(data).athletes.length) kinds.push('leaders');
	}
	if (parseNews(data).length) kinds.push('news');
	if (parseTeams(data).length) kinds.push('teams');
	return kinds;
}
