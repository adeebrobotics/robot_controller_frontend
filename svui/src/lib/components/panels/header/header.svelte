<script lang="ts">
    import { Cable, Settings2, Sun, Moon, OctagonAlert, PanelTop, SlidersHorizontal } from '@lucide/svelte';
    import { goto } from '$app/navigation';
    import { toggleMode } from "mode-watcher";
    import { systemService } from '$lib/services/system.service';
    import { ui } from '$lib/stores/system/ui.svelte';
    import AdeebLogo from '$lib/assets/Adeeb.png';
    import { Button } from "$lib/components/ui/button/index.js";
    import AlarmStatusIndicator from "$lib/components/ui/alarm-status/AlarmStatusIndicator.svelte";
    import UiSettingsDialog from "$lib/components/panels/header/ui-settings-dialog.svelte";

    let uiSettingsOpen = $state(false);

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
  class="bg-background sticky top-0 z-10 flex h-[57px] items-center gap-1 border-b px-4"
>
   <a href="https://adeebrobotics.com/" target="_blank" rel="noopener noreferrer" aria-label="Visit Adeeb Robotics website">
     <img src={AdeebLogo} alt="Adeeb Robotics" class="h-10 w-auto" />
   </a>
  <!-- <Drawer.Root>
    <Drawer.Trigger asChild let:builder>
      <Button builders={[builder]} variant="ghost" size="icon" class="md:hidden">
        <Settings2 class="size-4" />
        <span class="sr-only">Settings</span>
      </Button>
    </Drawer.Trigger>
    <Drawer.Content class="max-h-[80vh]">
      <Drawer.Header>
        <Drawer.Title>Configuration</Drawer.Title>
        <Drawer.Description>
          Configure the settings for the model and messages.
        </Drawer.Description>
      </Drawer.Header>
      <div class="overflow-auto p-4 pt-0">
        <SettingsPanel />
      </div>
    </Drawer.Content>
  </Drawer.Root> -->
  
  <div class="ml-auto flex items-center gap-2">
    <AlarmStatusIndicator />
    <Button onclick={openConnectionSetup} variant="outline" size="icon" title="Connection setup" aria-label="Connection setup">
      <Cable class="h-[1.2rem] w-[1.2rem]" />
    </Button>
    <Button onclick={() => uiSettingsOpen = true} variant="outline" size="icon" title="UI Settings" aria-label="UI Settings">
      <SlidersHorizontal class="h-[1.2rem] w-[1.2rem]" />
      <span class="sr-only">UI Settings</span>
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
