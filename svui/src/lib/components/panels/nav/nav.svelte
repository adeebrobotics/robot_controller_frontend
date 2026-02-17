<script lang="ts">
    import { Triangle, SquareTerminal, Settings, LifeBuoy, Book, SquareUser, Joystick, FileCode2 , Table  } from '@lucide/svelte';
    import { Button } from "$lib/components/ui/button/index.js";
    import * as Tooltip from "$lib/components/ui/tooltip/index.js";

    import { activePanel, setActivePanel as _setActivePanel } from "$lib/stores/navigation.svelte";

    const setActivePanel = (panel: string) => { _setActivePanel(panel); }

</script>
  
<Tooltip.Provider>
<aside class="inset-y fixed left-0 z-20 flex h-full flex-col border-r">
    <div class="border-b p-2">
      <Button variant="outline" size="icon" aria-label="Home">
        <Triangle class="size-5" />
      </Button>
    </div>
    <nav class="grid gap-1 p-2">      
      <Tooltip.Root>
        <Tooltip.Trigger 
          class="inline-flex items-center justify-center rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 {activePanel() === 'settings' ? 'bg-muted' : ''}"
          aria-label="Settings"
          onclick={() => setActivePanel('settings')}
        >
          <Settings class="size-5" />
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>Settings</Tooltip.Content>
      </Tooltip.Root>
      
      <Tooltip.Root>
        <Tooltip.Trigger 
          class="inline-flex items-center justify-center rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 {activePanel() === 'scripting' ? 'bg-muted' : ''}"
          aria-label="Scripting"
          onclick={() => setActivePanel('scripting')}
        >
          <FileCode2 class="size-5" />
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>Scripting</Tooltip.Content>
      </Tooltip.Root>
      
      <Tooltip.Root>
        <Tooltip.Trigger 
          class="inline-flex items-center justify-center rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 {activePanel() === 'jog' ? 'bg-muted' : ''}"
          aria-label="Jog Control"
          onclick={() => setActivePanel('jog')}
        >
          <Joystick class="size-5" />
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>Jog Control</Tooltip.Content>
      </Tooltip.Root>
    
      <Tooltip.Root>
        <Tooltip.Trigger 
          class="inline-flex items-center justify-center rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 {activePanel() === 'server_state' ? 'bg-muted' : ''}"
          aria-label="Server State"
          onclick={() => setActivePanel('server_state')}
        >
          <SquareTerminal class="size-5" />
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>Server State</Tooltip.Content>
      </Tooltip.Root>
    
      <Tooltip.Root>
        <Tooltip.Trigger 
          class="inline-flex items-center justify-center rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 {activePanel() === 'ethercat' ? 'bg-muted' : ''}"
          aria-label="EtherCAT"
          onclick={() => setActivePanel('ethercat')}
        >
          <Table class="size-5" />
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>EtherCAT</Tooltip.Content>
      </Tooltip.Root>
    
    </nav>
    <nav class="mt-auto grid gap-1 p-2" style="display:none;">
            
      <Tooltip.Root>
        <Tooltip.Trigger 
          class="inline-flex items-center justify-center rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 {activePanel() === 'documentation' ? 'bg-muted' : ''}"
          aria-label="Documentation"
          onclick={() => setActivePanel('documentation')}
        >
          <Book class="size-5" />
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>Documentation</Tooltip.Content>
      </Tooltip.Root>
      <Tooltip.Root>
        <Tooltip.Trigger 
          class="inline-flex items-center justify-center rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 mt-auto {activePanel() === 'help' ? 'bg-muted' : ''}"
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
  </aside>
</Tooltip.Provider>