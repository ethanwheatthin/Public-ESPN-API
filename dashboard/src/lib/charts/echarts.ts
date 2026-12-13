// Tree-shaken ECharts build: only the charts/components the dashboard uses.
import * as echarts from 'echarts/core';
import { BarChart, LineChart, RadarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent, TitleComponent, DataZoomComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([BarChart, LineChart, RadarChart, GridComponent, TooltipComponent, LegendComponent, TitleComponent, DataZoomComponent, CanvasRenderer]);

export { echarts };
export type { EChartsCoreOption as ChartOption } from 'echarts/core';

/** Chart palette on paper: field green, ink-gray, then distinct companions (each differs in lightness). */
export const PALETTE = ['#1E5E46', '#8A857A', '#C2410C', '#3B6FB6', '#6B4FA0', '#B08A1E'];

export const INK = '#1A1915';
export const MUTED = '#5E5A52';
export const LINE = '#E6E3DB';

export const AXIS = {
	axisLine: { lineStyle: { color: LINE } },
	axisTick: { show: false },
	axisLabel: { color: MUTED, fontSize: 11 },
	splitLine: { lineStyle: { color: '#EFECE5' } }
};

export const TOOLTIP = {
	backgroundColor: '#FFFFFF',
	borderColor: LINE,
	borderWidth: 1,
	padding: [8, 12],
	textStyle: { color: INK, fontSize: 12 },
	extraCssText: 'box-shadow: 0 4px 16px rgb(26 25 21 / 0.08); border-radius: 8px;'
};

export const LEGEND = { textStyle: { color: MUTED, fontSize: 12 }, icon: 'roundRect', itemWidth: 12, itemHeight: 3 };

/** '#rrggbb' from ESPN's bare 'rrggbb' team colors; falls back when too light to see on paper. */
export function teamColor(hex: string | undefined, fallback: string): string {
	if (!hex || !/^[0-9a-f]{6}$/i.test(hex)) return fallback;
	const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
	const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
	// Too light to see on paper
	return lum > 215 ? fallback : `#${hex}`;
}
