<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import { logger } from '$lib/utils/logger';
	import { ModeWatcher } from "mode-watcher";
	import Nav from "$lib/components/panels/nav/nav.svelte";
	import Header from "$lib/components/panels/header/header.svelte";
	import StatusBar from "$lib/components/panels/statusbar/statusbar.svelte";
	import { Toaster } from "$lib/components/ui/sonner";
	import ControllerDashboard from '$lib/components/controller/controller-dashboard.svelte';
	
	let { children } = $props();
	const isControllerArea = $derived(page.url.pathname === '/' || page.url.pathname === '/info_page');
	const isControllerHome = $derived(page.url.pathname === '/');
	logger.enableSyslog(true, 'system');
	logger.enableSyslog(true, 'ui');
	logger.info('System and UI log enabled');
</script>

<ModeWatcher />
<div class="h-screen w-full">
	<Nav />
	<div class="flex flex-col ml-[53px] h-full">
		<header>
			<Header />
		</header>
		<main class="flex-1 overflow-auto pb-8">
			{#if isControllerArea}
				<div class="h-full" class:hidden={!isControllerHome}>
					<ControllerDashboard />
				</div>
				<div class="h-full" class:hidden={isControllerHome}>
					{@render children()}
				</div>
			{:else}
				{@render children()}
			{/if}
		</main>
		<footer>
			<StatusBar />
		</footer>
	</div>
	<Toaster />
</div>
