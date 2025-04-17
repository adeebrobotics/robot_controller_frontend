<script lang="ts">
    import Share from "lucide-svelte/icons/share";
    import Settings2 from "lucide-svelte/icons/settings-2";
    import Sun from "lucide-svelte/icons/sun";
    import Moon from "lucide-svelte/icons/moon";
    import { toggleMode } from "mode-watcher";
    
    import { Button } from "$lib/components/ui/button/index.js";
    import * as Drawer from "$lib/components/ui/drawer/index.js";
    // import SettingsPanel from "$lib/components/panels/settings/settings.svelte";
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
  <Button on:click={toggleMode} variant="outline" size="icon" class="ml-auto">
    <Sun
      class="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0"
    />
    <Moon
      class="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100"
    />
    <span class="sr-only">Toggle theme</span>
  </Button>
  <Button variant="outline" size="sm" class="gap-1.5 text-sm">
    <Share class="size-3.5" />
    Share
  </Button>
</header>
