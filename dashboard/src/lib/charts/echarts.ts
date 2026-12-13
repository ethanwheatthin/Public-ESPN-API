// Tree-shaken ECharts build: only the charts/components the dashboard uses.
import * as echarts from 'echarts/core';
import { BarChart, LineChart, RadarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent, TitleComponent, DataZoomComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([BarChart, LineChart, RadarChart, GridComponent, TooltipComponent, LegendComponent, TitleComponent, DataZoomComponent, CanvasRenderer]);

export { echarts };
export type { EChartsCoreOption as ChartOption } from 'echarts/core';

/** Shared palette — ESPN red first, then high-contrast companions on dark. */
export const PALETTE = ['#ff5252', '#4fc3f7', '#ffd54f', '#81c784', '#ba68c8', '#ff8a65'];

export const AXIS = {
	axisLine: { lineStyle: { color: '#4b5563' } },
	axisLabel: { color: '#9ca3af' },
	splitLine: { lineStyle: { color: '#1f2937' } }
};

export const TOOLTIP = {
	backgroundColor: '#111827',
	borderColor: '#374151',
	textStyle: { color: '#e5e7eb' }
};

/** '#rrggbb' from ESPN's bare 'rrggbb' team colors; falls back when too dark to see on our background. */
export function teamColor(hex: string | undefined, fallback: string): string {
	if (!hex || !/^[0-9a-f]{6}$/i.test(hex)) return fallback;
	const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
	const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
	return lum < 50 ? fallback : `#${hex}`;
}
