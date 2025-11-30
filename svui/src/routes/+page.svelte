<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	
	onMount(() => {
		// Redirect to main app on mount
		goto('/app');
	});
</script>

<div class="min-h-screen flex items-center justify-center bg-background">
	<div class="text-center">
		<h1 class="text-2xl font-bold mb-4">Loading...</h1>
		<p class="text-muted-foreground">Redirecting to application</p>
	</div>
</div>
