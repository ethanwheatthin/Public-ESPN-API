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
	<div class="panel py-14 text-center"><span class="loading loading-spinner loading-sm text-muted"></span></div>
{:else if error}
	<div class="panel py-12 px-6 text-center">
		<p class="font-medium mb-1">Couldn't load this from ESPN</p>
		<code class="font-mono text-xs text-muted break-all">{error}</code>
		{#if onretry}<div class="mt-5"><button class="btn-line" onclick={onretry}>Try again</button></div>{/if}
	</div>
{:else if empty}
	<div class="panel py-14 text-center text-muted text-sm">{emptyText}</div>
{/if}
