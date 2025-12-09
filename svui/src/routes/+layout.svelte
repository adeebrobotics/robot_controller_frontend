<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { logger } from '$lib/utils/logger';
	import { pyscriptService } from '$lib/services/pyscript.service';
	import { ModeWatcher } from "mode-watcher";
	import Nav from "$lib/components/panels/nav/nav.svelte";
	import Header from "$lib/components/panels/header/header.svelte";
	import StatusBar from "$lib/components/panels/statusbar/statusbar.svelte";
	import { Toaster } from "$lib/components/ui/sonner";
	
	let { children } = $props();
	logger.enableSyslog(true, 'system');
	logger.enableSyslog(true, 'ui');
	logger.info('System and UI log enabled');
	
	// Initialize PyScript service
	onMount(() => {
		pyscriptService.init();
	});
</script>

<ModeWatcher />
<div class="h-screen w-full">
	<Nav />
	<div class="flex flex-col ml-[53px] h-full">
		<header>
			<Header />
		</header>
		<main class="flex-1 overflow-auto pb-8">
			{@render children()}
		</main>
		<footer>
			<StatusBar />
		</footer>
	</div>
	<Toaster />
</div>
