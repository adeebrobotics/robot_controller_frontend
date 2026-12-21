<script lang="ts">
    import { goto } from '$app/navigation';
    import { page } from '$app/state';
    import { Triangle, SquareTerminal, Settings, LifeBuoy, Book, SquareUser, Joystick, FileCode2 , Table  } from '@lucide/svelte';
    import { Button } from "$lib/components/ui/button/index.js";
    import * as Tooltip from "$lib/components/ui/tooltip/index.js";

    import { ui } from "$lib/stores/system/ui.svelte";

    const isControllerPage = $derived(page.url.pathname === '/');

    const handlePanelClick = (panel: string) => {
        if (ui.isUndocked(panel)) {
            ui.toggleDialog(panel);
        } else {
            ui.togglePanel(panel);
        }
    };

    const isNavActive = (panel: string) => {
        if (ui.isUndocked(panel)) {
            return ui.isDialogOpen(panel);
        }
        return ui.isPanel(panel);
    };

    const setActivePanel = (panel: string) => handlePanelClick(panel);

</script>
  
<Tooltip.Provider>
<aside class="inset-y fixed left-0 z-20 flex h-full w-[57px] shrink-0 flex-col border-r">
    <div class="border-b p-2">
      <Button variant="outline" size="icon" aria-label="Info" title="Info" onclick={() => goto('/info_page')}>
        <Triangle class="size-5" />
      </Button>
    </div>
    {#if isControllerPage}
    <nav class="grid gap-1 p-2">      
      <Tooltip.Root>
        <Tooltip.Trigger 
          class="inline-flex relative items-center justify-center rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 {isNavActive('settings') ? 'bg-muted' : ''}"
          aria-label="Settings"
          onclick={() => handlePanelClick('settings')}
        >
          <Settings class="size-5" />
          {#if ui.isUndocked('settings')}
            <span class="absolute top-1 right-1 size-1.5 rounded-full bg-primary" title="Undocked"></span>
          {/if}
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>
          Settings{ui.isUndocked('settings') ? ' (Undocked)' : ''}
        </Tooltip.Content>
      </Tooltip.Root>

      <Tooltip.Root>
        <Tooltip.Trigger 
          class="inline-flex relative items-center justify-center rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 {isNavActive('scripting') ? 'bg-muted' : ''}"
          aria-label="Scripting"
          onclick={() => handlePanelClick('scripting')}
        >
          <FileCode2 class="size-5" />
          {#if ui.isUndocked('scripting')}
            <span class="absolute top-1 right-1 size-1.5 rounded-full bg-primary" title="Undocked"></span>
          {/if}
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>
          Scripting{ui.isUndocked('scripting') ? ' (Undocked)' : ''}
        </Tooltip.Content>
      </Tooltip.Root>
      
      <Tooltip.Root>
        <Tooltip.Trigger 
          class="inline-flex relative items-center justify-center rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 {isNavActive('jog') ? 'bg-muted' : ''}"
          aria-label="Jog Control"
          onclick={() => handlePanelClick('jog')}
        >
          <Joystick class="size-5" />
          {#if ui.isUndocked('jog')}
            <span class="absolute top-1 right-1 size-1.5 rounded-full bg-primary" title="Undocked"></span>
          {/if}
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>
          Jog Control{ui.isUndocked('jog') ? ' (Undocked)' : ''}
        </Tooltip.Content>
      </Tooltip.Root>
    
      <Tooltip.Root>
        <Tooltip.Trigger 
          class="inline-flex relative items-center justify-center rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 {isNavActive('server_state') ? 'bg-muted' : ''}"
          aria-label="Server State"
          onclick={() => handlePanelClick('server_state')}
        >
          <SquareTerminal class="size-5" />
          {#if ui.isUndocked('server_state')}
            <span class="absolute top-1 right-1 size-1.5 rounded-full bg-primary" title="Undocked"></span>
          {/if}
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>
          Server State{ui.isUndocked('server_state') ? ' (Undocked)' : ''}
        </Tooltip.Content>
      </Tooltip.Root>
    
      <Tooltip.Root>
        <Tooltip.Trigger 
          class="inline-flex relative items-center justify-center rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 {isNavActive('ethercat') ? 'bg-muted' : ''}"
          aria-label="EtherCAT"
          onclick={() => handlePanelClick('ethercat')}
        >
          <Table class="size-5" />
          {#if ui.isUndocked('ethercat')}
            <span class="absolute top-1 right-1 size-1.5 rounded-full bg-primary" title="Undocked"></span>
          {/if}
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>
          EtherCAT{ui.isUndocked('ethercat') ? ' (Undocked)' : ''}
        </Tooltip.Content>
      </Tooltip.Root>
    
    </nav>
    <nav class="mt-auto grid gap-1 p-2" style="display:none;">
            
      <Tooltip.Root>
        <Tooltip.Trigger 
          class="inline-flex items-center justify-center rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 {ui.isPanel('documentation') ? 'bg-muted' : ''}"
          aria-label="Documentation"
          onclick={() => setActivePanel('documentation')}
        >
          <Book class="size-5" />
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>Documentation</Tooltip.Content>
      </Tooltip.Root>
      <Tooltip.Root>
        <Tooltip.Trigger 
          class="inline-flex items-center justify-center rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 mt-auto {ui.isPanel('help') ? 'bg-muted' : ''}"
          aria-label="Help"
          onclick={() => setActivePanel('help')}
        >
          <LifeBuoy class="size-5" />
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>Help</Tooltip.Content>
      </Tooltip.Root>
      <Tooltip.Root>
        <Tooltip.Trigger 
          class="inline-flex items-center justify-center rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 mt-auto"
          aria-label="Account"
        >
          <SquareUser class="size-5" />
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>Account</Tooltip.Content>
      </Tooltip.Root>
    </nav>
    {/if}
  </aside>
</Tooltip.Provider>
