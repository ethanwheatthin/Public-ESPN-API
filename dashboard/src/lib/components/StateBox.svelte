<script lang="ts">
	let { loading = false, error = null, empty = false, emptyText = 'No data', onretry }: {
		loading?: boolean;
		error?: string | null;
		empty?: boolean;
		emptyText?: string;
		onretry?: () => void;
	} = $props();
</script>

{#if loading}
	<div class="panel py-12 text-center"><span class="loading loading-spinner text-espn-red"></span></div>
{:else if error}
	<div class="panel border-red-900 bg-red-950/30 py-10 text-center">
		<p class="text-red-400 mb-2">Request failed</p>
		<code class="text-xs text-gray-400 break-all">{error}</code>
		{#if onretry}<div class="mt-4"><button class="btn btn-sm btn-outline" onclick={onretry}>Retry</button></div>{/if}
	</div>
{:else if empty}
	<div class="panel py-12 text-center text-gray-500">{emptyText}</div>
{/if}
