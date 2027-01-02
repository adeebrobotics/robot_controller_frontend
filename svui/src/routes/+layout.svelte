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
	import ShortcutsDialog from '$lib/components/panels/header/shortcuts-dialog.svelte';
	import { dispatchShortcutAction, getShortcutEditor } from '$lib/services/shortcut.service';
	import { goto } from '$app/navigation';
	
	let { children } = $props();
	let shortcutsOpen = $state(false);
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
		const handleKeydown = (event: KeyboardEvent) => {
			const target = event.target;
			const isTyping = target instanceof HTMLElement && (
				target.matches('input, textarea, select') ||
				target.isContentEditable ||
				!!target.closest('.cm-editor')
			);
			const isCtrlS = event.ctrlKey && !event.altKey && event.key.toLowerCase() === 's';
			const isHelp = event.key === 'F1' || (event.ctrlKey && event.key === '/');
			const isViewShortcut = event.ctrlKey && !event.altKey && /^[1-7]$/.test(event.key);
			const scriptingAvailable = ui.isPanel('scripting') || ui.isDialogOpen('scripting');
			const scriptEditorTarget = target instanceof HTMLElement && (
				!!target.closest('.cm-editor') ||
				(target.tagName === 'TEXTAREA' && getShortcutEditor() === 'gcode')
			);

			if (isCtrlS && scriptingAvailable && (!isTyping || scriptEditorTarget)) {
				event.preventDefault();
				dispatchShortcutAction('save');
				return;
			}
			if (isTyping) return;
			if (isHelp) {
				event.preventDefault();
				shortcutsOpen = true;
				return;
			}
			if (!isViewShortcut) return;
			event.preventDefault();
			const view = Number(event.key);
			const panelByView: Record<number, string> = {
				2: 'settings', 3: 'scripting', 4: 'jog', 5: 'server_state', 6: 'ethercat',
			};
			if (view === 1) {
				ui.setPanel(null);
				if (page.url.pathname === '/info_page') void goto('/');
			} else if (view === 7) {
				void goto('/info_page');
			} else {
				const panel = panelByView[view];
				if (ui.isUndocked(panel)) ui.setDialogOpen(panel, true);
				else ui.setPanel(panel);
				if (page.url.pathname === '/info_page') void goto('/');
			}
		};
		window.addEventListener('keydown', handleKeydown);
		return () => {
			compactQuery.removeEventListener('change', updateViewport);
			phoneQuery.removeEventListener('change', updateViewport);
			window.removeEventListener('keydown', handleKeydown);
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
	<ShortcutsDialog open={shortcutsOpen} onOpenChange={(open) => shortcutsOpen = open} />
</div>
