<script lang="ts">
	let { src, alt = '', size = 32 }: { src?: string; alt?: string; size?: number } = $props();
	let failed = $state(false);
</script>

{#if src && !failed}
	<img {src} {alt} width={size} height={size} class="object-contain shrink-0" style="width:{size}px;height:{size}px" loading="lazy" onerror={() => (failed = true)} />
{:else}
	<div class="rounded-md bg-line-soft grid place-items-center text-[10px] font-medium text-muted shrink-0" style="width:{size}px;height:{size}px">{alt.slice(0, 3)}</div>
{/if}
