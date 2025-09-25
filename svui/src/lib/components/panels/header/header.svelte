<script lang="ts">
    import { Settings2, Sun, Moon, OctagonAlert } from '@lucide/svelte';
    import { toggleMode } from "mode-watcher";
    import { getServerInstance } from '$lib/api/server';
    
    import { Button } from "$lib/components/ui/button/index.js";

    // Handle emergency stop
    async function handleEmergencyStop() {
        try {
            console.log('Emergency stop triggered');
            const server = getServerInstance();
            await server.emergencyStop();
            console.log('Emergency stop command sent successfully');
        } catch (error) {
            console.error('Failed to send emergency stop command:', error);
        }
    }
</script>

<header
  class="bg-background sticky top-0 z-10 flex h-[57px] items-center gap-1 border-b px-4"
>
  <h1 class="text-xl font-semibold">ADEEB Robotics</h1>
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
      <Button onclick={toggleMode} variant="outline" size="icon" class="ml-auto">
    <Sun
      class="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0"
    />
    <Moon
      class="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100"
    />
    <span class="sr-only">Toggle theme</span>
  </Button>
  <Button 
    variant="destructive" 
    size="lg" 
    class="gap-3 text-lg font-bold bg-red-600 hover:bg-red-700 text-white border-red-600 hover:border-red-700 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105 px-6 py-3 h-14 min-w-[120px]"
    onclick={handleEmergencyStop}
    title="Emergency Stop"
  >
    <OctagonAlert class="size-6" />
    STOP
  </Button>
</header>
