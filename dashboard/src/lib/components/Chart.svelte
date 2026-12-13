<script lang="ts">
	import { onMount } from 'svelte';
	import { echarts, type ChartOption } from '$lib/charts/echarts';

	let { option, height = 360 }: { option: ChartOption; height?: number } = $props();

	let el: HTMLDivElement;
	let chart: ReturnType<typeof echarts.init> | undefined;

	onMount(() => {
		chart = echarts.init(el, undefined, { renderer: 'canvas' });
		const ro = new ResizeObserver(() => chart?.resize());
		ro.observe(el);
		return () => {
			ro.disconnect();
			chart?.dispose();
			chart = undefined;
		};
	});

	$effect(() => {
		// notMerge so removed series/categories disappear
		chart?.setOption({ backgroundColor: 'transparent', textStyle: { fontFamily: 'inherit' }, ...option }, true);
	});

	$effect(() => {
		void height;
		chart?.resize();
	});
</script>

<div bind:this={el} style="width:100%;height:{height}px"></div>
