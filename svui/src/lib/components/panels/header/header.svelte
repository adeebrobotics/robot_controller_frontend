<script lang="ts">
    import Share from "lucide-svelte/icons/share";
    import Settings2 from "lucide-svelte/icons/settings-2";
    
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
  <Button variant="outline" size="sm" class="ml-auto gap-1.5 text-sm">
    <Share class="size-3.5" />
    Share
  </Button>
</header>
