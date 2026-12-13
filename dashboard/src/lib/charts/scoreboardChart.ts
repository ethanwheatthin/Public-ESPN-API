import type { GameView } from '$lib/api/sportsData';
import { AXIS, INK, LEGEND, LINE, MUTED, PALETTE, TOOLTIP, type ChartOption } from './echarts';

/** Horizontal grouped bars: away vs home score for every game that has started. */
export function scoreboardBars(games: GameView[]): ChartOption {
	const live = games.filter((g) => g.state !== 'pre' && (g.home.score != null || g.away.score != null));
	return {
		tooltip: { ...TOOLTIP, trigger: 'axis', axisPointer: { type: 'shadow' } },
		legend: { ...LEGEND, data: ['Away', 'Home'], top: 0 },
		grid: { left: 90, right: 30, top: 30, bottom: 20 },
		xAxis: { type: 'value', ...AXIS },
		yAxis: { type: 'category', data: live.map((g) => `${g.away.abbrev} @ ${g.home.abbrev}`), inverse: true, ...AXIS },
		series: [
			{ name: 'Away', type: 'bar', data: live.map((g) => g.away.score ?? 0), itemStyle: { color: PALETTE[1], borderRadius: [0, 3, 3, 0] }, label: { show: true, position: 'right', color: INK } },
			{ name: 'Home', type: 'bar', data: live.map((g) => g.home.score ?? 0), itemStyle: { color: PALETTE[0], borderRadius: [0, 3, 3, 0] }, label: { show: true, position: 'right', color: INK } }
		]
	};
}

export function scoreboardBarsHeight(games: GameView[]): number {
	const n = games.filter((g) => g.state !== 'pre').length;
	return Math.max(160, n * 44 + 60);
}

/** Cumulative score by period ("momentum") built from linescores. */
export function momentumChart(game: GameView, periodLabel = 'P'): ChartOption {
	const n = Math.max(game.home.linescores.length, game.away.linescores.length);
	const cum = (ls: number[]) => {
		let t = 0;
		return Array.from({ length: n }, (_, i) => (t += ls[i] ?? 0));
	};
	// Home in field green, away in warm gray — team colors are often too close to tell apart.
	const awayC = PALETTE[1];
	const homeC = PALETTE[0];
	return {
		tooltip: { ...TOOLTIP, trigger: 'axis' },
		legend: { ...LEGEND, data: [game.away.abbrev, game.home.abbrev], top: 0 },
		grid: { left: 40, right: 20, top: 30, bottom: 30 },
		xAxis: { type: 'category', data: ['Start', ...Array.from({ length: n }, (_, i) => `${periodLabel}${i + 1}`)], boundaryGap: false, ...AXIS },
		yAxis: { type: 'value', ...AXIS },
		series: [
			{ name: game.away.abbrev, type: 'line', smooth: true, symbolSize: 7, data: [0, ...cum(game.away.linescores)], itemStyle: { color: awayC }, areaStyle: { opacity: 0.06 } },
			{ name: game.home.abbrev, type: 'line', smooth: true, symbolSize: 7, data: [0, ...cum(game.home.linescores)], itemStyle: { color: homeC }, areaStyle: { opacity: 0.06 } }
		]
	};
}
