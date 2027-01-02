<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { logger } from '$lib/utils/logger';
	import { ui } from '$lib/stores/system/ui.svelte';
	import { ModeWatcher } from "mode-watcher";
	import Nav from "$lib/components/panels/nav/nav.svelte";
	import Header from "$lib/components/panels/header/header.svelte";
	import StatusBar from "$lib/components/panels/statusbar/statusbar.svelte";
	import { Toaster } from "$lib/components/ui/sonner";
	import ControllerDashboard from '$lib/components/controller/controller-dashboard.svelte';
	
	let { children } = $props();
	const isControllerArea = $derived(page.url.pathname === '/' || page.url.pathname === '/info_page');
	const isControllerHome = $derived(page.url.pathname === '/');

	onMount(() => {
		const compactQuery = window.matchMedia('(max-width: 1023px), (max-width: 1366px) and (pointer: coarse)');
		const phoneQuery = window.matchMedia('(max-width: 767px)');
		const updateViewport = () => {
			ui.setCompactMode(compactQuery.matches);
			ui.setPhoneMode(phoneQuery.matches);
		};
		updateViewport();
		compactQuery.addEventListener('change', updateViewport);
		phoneQuery.addEventListener('change', updateViewport);
		return () => {
			compactQuery.removeEventListener('change', updateViewport);
			phoneQuery.removeEventListener('change', updateViewport);
		};
	});

	logger.enableSyslog(true, 'system');
	logger.enableSyslog(true, 'ui');
	logger.info('System and UI log enabled');
</script>

<ModeWatcher />
<div class="h-dvh w-full">
	<Nav />
	<div class={ui.compactMode() ? 'flex h-full flex-col' : 'ml-[57px] flex h-full flex-col'}>
		<header>
			<Header />
		</header>
		<main class="flex-1 overflow-auto" class:pb-20={ui.compactMode()} class:pb-8={!ui.compactMode()}>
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
		<footer class:hidden={page.url.pathname === '/info_page'}>
			<StatusBar />
		</footer>
	</div>
	<Toaster />
</div>
