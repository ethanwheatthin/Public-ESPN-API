import { winPct, type StandingRow, type StandingsGroup } from '$lib/api/sportsData';
import { AXIS, PALETTE, TOOLTIP, type ChartOption } from './echarts';

/** Win % per team for one group, sorted descending. */
export function winPctBars(group: StandingsGroup): ChartOption {
	const rows = group.rows
		.map((r) => ({ r, p: winPct(r) }))
		.filter((x) => x.p != null)
		.sort((a, b) => b.p! - a.p!);
	return {
		tooltip: { ...TOOLTIP, trigger: 'axis', valueFormatter: (v: unknown) => `${(Number(v) * 100).toFixed(1)}%` },
		grid: { left: 50, right: 20, top: 20, bottom: 30 },
		xAxis: { type: 'category', data: rows.map((x) => x.r.abbrev || x.r.name), ...AXIS, axisLabel: { color: '#9ca3af', rotate: rows.length > 10 ? 45 : 0 } },
		yAxis: { type: 'value', max: 1, ...AXIS, axisLabel: { color: '#9ca3af', formatter: (v: number) => `${Math.round(v * 100)}%` } },
		series: [{ type: 'bar', data: rows.map((x) => x.p), itemStyle: { color: PALETTE[0], borderRadius: [4, 4, 0, 0] } }]
	};
}

/**
 * Head-to-head radar for 2+ teams. Each axis is normalized to the league max for that stat,
 * so stats with different scales (wins vs points) share one chart.
 */
export function teamRadar(teams: StandingRow[], allRows: StandingRow[], keys: string[]): ChartOption {
	const usable = keys.filter((k) => teams.every((t) => t.stats[k]?.value != null));
	const max = (k: string) => Math.max(...allRows.map((r) => Math.abs(r.stats[k]?.value ?? 0)), 1);
	return {
		tooltip: { ...TOOLTIP },
		legend: { data: teams.map((t) => t.name), textStyle: { color: '#9ca3af' }, bottom: 0 },
		radar: {
			indicator: usable.map((k) => ({ name: teams[0].stats[k].label, max: max(k) })),
			axisName: { color: '#9ca3af' },
			splitLine: { lineStyle: { color: '#374151' } },
			splitArea: { show: false },
			axisLine: { lineStyle: { color: '#374151' } }
		},
		series: [
			{
				type: 'radar',
				data: teams.map((t, i) => ({
					name: t.name,
					value: usable.map((k) => Math.abs(t.stats[k].value ?? 0)),
					itemStyle: { color: PALETTE[i % PALETTE.length] },
					areaStyle: { opacity: 0.15 }
				}))
			}
		]
	};
}
