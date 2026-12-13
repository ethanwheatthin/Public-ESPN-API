import type { AthleteStats, StatDef } from '$lib/api/sportsData';
import { AXIS, PALETTE, TOOLTIP, type ChartOption } from './echarts';

/** Top-N horizontal bar leaderboard for one stat. */
export function leaderBars(athletes: AthleteStats[], stat: StatDef, top = 20): ChartOption {
	const rows = athletes
		.filter((a) => a.stats[stat.key]?.value != null)
		.sort((a, b) => b.stats[stat.key].value! - a.stats[stat.key].value!)
		.slice(0, top);
	return {
		tooltip: { ...TOOLTIP, trigger: 'axis', axisPointer: { type: 'shadow' } },
		grid: { left: 150, right: 50, top: 10, bottom: 20 },
		xAxis: { type: 'value', ...AXIS },
		yAxis: { type: 'category', inverse: true, data: rows.map((a) => `${a.name}${a.team ? ` (${a.team})` : ''}`), ...AXIS },
		series: [
			{
				type: 'bar',
				name: stat.displayName,
				data: rows.map((a, i) => ({ value: a.stats[stat.key].value, itemStyle: { color: i < 3 ? PALETTE[0] : '#b71c1c' } })),
				label: { show: true, position: 'right', color: '#e5e7eb' },
				itemStyle: { borderRadius: [0, 4, 4, 0] }
			}
		]
	};
}

/** Radar comparing athletes; each axis normalized to the leaderboard max. */
export function athleteRadar(selected: AthleteStats[], all: AthleteStats[], stats: StatDef[]): ChartOption {
	const usable = stats.filter((s) => selected.every((a) => a.stats[s.key]?.value != null));
	const max = (k: string) => Math.max(...all.map((a) => Math.abs(a.stats[k]?.value ?? 0)), 1);
	return {
		tooltip: { ...TOOLTIP },
		legend: { data: selected.map((a) => a.name), textStyle: { color: '#9ca3af' }, bottom: 0 },
		radar: {
			indicator: usable.map((s) => ({ name: s.label, max: max(s.key) })),
			axisName: { color: '#9ca3af' },
			splitLine: { lineStyle: { color: '#374151' } },
			splitArea: { show: false },
			axisLine: { lineStyle: { color: '#374151' } }
		},
		series: [
			{
				type: 'radar',
				data: selected.map((a, i) => ({
					name: a.name,
					value: usable.map((s) => Math.abs(a.stats[s.key].value ?? 0)),
					itemStyle: { color: PALETTE[i % PALETTE.length] },
					areaStyle: { opacity: 0.15 }
				}))
			}
		]
	};
}

/** Grouped bars for one athlete across many stats (NFL-style breakdown). */
export function athleteBreakdown(a: AthleteStats, stats: StatDef[]): ChartOption {
	const rows = stats.filter((s) => a.stats[s.key]?.value != null);
	return {
		tooltip: { ...TOOLTIP, trigger: 'axis', axisPointer: { type: 'shadow' } },
		grid: { left: 50, right: 20, top: 20, bottom: 60 },
		xAxis: { type: 'category', data: rows.map((s) => s.label), ...AXIS, axisLabel: { color: '#9ca3af', rotate: 45 } },
		yAxis: { type: 'value', ...AXIS },
		series: [{ type: 'bar', data: rows.map((s) => a.stats[s.key].value), itemStyle: { color: PALETTE[1], borderRadius: [4, 4, 0, 0] } }]
	};
}
