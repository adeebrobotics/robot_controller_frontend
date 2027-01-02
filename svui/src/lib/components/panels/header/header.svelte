<script lang="ts">
    import { Cable, Sun, Moon, OctagonAlert, PanelTop, SlidersHorizontal, ArrowLeft, Keyboard } from '@lucide/svelte';
    import { goto } from '$app/navigation';
    import { page } from '$app/state';
    import { toggleMode } from "mode-watcher";
    import { systemService } from '$lib/services/system.service';
    import { ui } from '$lib/stores/system/ui.svelte';
    import AdeebLogo from '$lib/assets/Adeeb.png';
    import { Button } from "$lib/components/ui/button/index.js";
    import AlarmStatusIndicator from "$lib/components/ui/alarm-status/AlarmStatusIndicator.svelte";
    import UiSettingsDialog from "$lib/components/panels/header/ui-settings-dialog.svelte";
    import ShortcutsDialog from "$lib/components/panels/header/shortcuts-dialog.svelte";

    let uiSettingsOpen = $state(false);
    let shortcutsOpen = $state(false);

    // Handle emergency stop
    async function handleEmergencyStop() {
        try {
            console.log('Emergency stop triggered');
            const response = await systemService.emergencyStop();
            if (!response.success) {
                throw new Error(response.error || 'Emergency stop command failed');
            }
            console.log('Emergency stop command sent successfully');
        } catch (error) {
            console.error('Failed to send emergency stop command:', error);
        }
    }

    // Handle toolbar toggle
    function handleToolbarToggle() {
        ui.toggleVizToolbar();
    }

    function openConnectionSetup() {
        ui.openSetup();
        if (window.location.pathname !== '/') {
            goto('/');
        }
    }
</script>

<header
  class="bg-background sticky top-0 z-10 flex h-14.25 items-center gap-1 border-b px-4" class:px-2={ui.compactMode()} class:px-4={!ui.compactMode()}
>
   <a href="https://adeebrobotics.com/" target="_blank" rel="noopener noreferrer" aria-label="Visit Adeeb Robotics website">
     <img src={AdeebLogo} alt="Adeeb Robotics" class="h-10 w-auto" class:h-8={ui.compactMode()} class:h-10={!ui.compactMode()} />
   </a>
  <div class="ml-auto flex items-center gap-2" class:gap-1={ui.compactMode()} class:gap-2={!ui.compactMode()}>
    <Button onclick={() => goto('/')} variant="outline" size="icon" title="Back to controller" aria-label="Back to controller" class={page.url.pathname === '/info_page' ? '' : 'hidden'}>
      <ArrowLeft class="h-[1.2rem] w-[1.2rem]" />
    </Button>
    <AlarmStatusIndicator />
    <Button onclick={openConnectionSetup} variant="outline" size="icon" title="Connection setup" aria-label="Connection setup">
      <Cable class="h-[1.2rem] w-[1.2rem]" />
    </Button>
    <Button onclick={() => uiSettingsOpen = true} variant="outline" size="icon" title="UI Settings" aria-label="UI Settings">
      <SlidersHorizontal class="h-[1.2rem] w-[1.2rem]" />
      <span class="sr-only">UI Settings</span>
    </Button>
    <Button onclick={() => shortcutsOpen = true} variant="outline" size="icon" title="Keyboard shortcuts (Ctrl+/ or F1)" aria-label="Keyboard shortcuts">
      <Keyboard class="h-[1.2rem] w-[1.2rem]" />
    </Button>
    <Button onclick={handleToolbarToggle} variant="outline" size="icon" title={ui.vizToolbarVisible() ? 'Hide Controls' : 'Show Controls'}>
      <PanelTop class="h-[1.2rem] w-[1.2rem]" />
      <span class="sr-only">{ui.vizToolbarVisible() ? 'Hide Controls' : 'Show Controls'}</span>
    </Button>
    <Button onclick={toggleMode} variant="outline" size="icon">
    <Sun
      class="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0"
    />
    <Moon
      class="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100"
    />
    <span class="sr-only">Toggle theme</span>
    </Button>
  </div>
</header>

<UiSettingsDialog bind:open={uiSettingsOpen} />
<ShortcutsDialog open={shortcutsOpen} onOpenChange={(open) => shortcutsOpen = open} />
