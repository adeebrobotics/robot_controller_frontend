<script lang="ts">
    import Triangle from "lucide-svelte/icons/triangle";
    import Bot from "lucide-svelte/icons/bot";
    import SquareTerminal from "lucide-svelte/icons/square-terminal";
    import CodeXML from "lucide-svelte/icons/code-xml";
    import Settings2 from "lucide-svelte/icons/settings-2";
    import LifeBuoy from "lucide-svelte/icons/life-buoy";
    import Book from "lucide-svelte/icons/book";
    import SquareUser from "lucide-svelte/icons/square-user";
    import Joystick from "lucide-svelte/icons/joystick";
    import FileCode2 from "lucide-svelte/icons/file-code-2";
  
    import { Button } from "$lib/components/ui/button/index.js";
    import * as Tooltip from "$lib/components/ui/tooltip/index.js";
    import { activePanel } from "$lib/stores/navigation.js";
    
    function setActivePanel(panel) {
      if ($activePanel === panel) {
        activePanel.set(null);
      } else {
        activePanel.set(panel);
      }
    }
</script>
  
<aside class="inset-y fixed left-0 z-20 flex h-full flex-col border-r">
    <div class="border-b p-2">
      <Button variant="outline" size="icon" aria-label="Home">
        <Triangle class="fill-foreground size-5" />
      </Button>
    </div>
    <nav class="grid gap-1 p-2">
      <Tooltip.Root>
        <Tooltip.Trigger asChild let:builder>
          <Button
            variant="ghost"
            size="icon"
            class="rounded-lg bg-muted={$activePanel === 'playground'}"
            aria-label="Playground"
            builders={[builder]}
            on:click={() => setActivePanel('playground')}
          >
            <SquareTerminal class="size-5" />
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>Playground</Tooltip.Content>
      </Tooltip.Root>
      
      <Tooltip.Root>
        <Tooltip.Trigger asChild let:builder>
          <Button
            variant="ghost"
            size="icon"
            class="rounded-lg bg-muted={$activePanel === 'scripting'}"
            aria-label="Scripting"
            builders={[builder]}
            on:click={() => setActivePanel('scripting')}
          >
            <FileCode2 class="size-5" />
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>Scripting</Tooltip.Content>
      </Tooltip.Root>
      
      <Tooltip.Root>
        <Tooltip.Trigger asChild let:builder>
          <Button
            variant="ghost"
            size="icon"
            class="rounded-lg bg-muted={$activePanel === 'jog'}"
            aria-label="Jog Control"
            builders={[builder]}
            on:click={() => setActivePanel('jog')}
          >
            <Joystick class="size-5" />
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>Jog Control</Tooltip.Content>
      </Tooltip.Root>
      
      <Tooltip.Root>
        <Tooltip.Trigger asChild let:builder>
          <Button
            variant="ghost"
            size="icon"
            class="rounded-lg bg-muted={$activePanel === 'models'}"
            aria-label="Models"
            builders={[builder]}
            on:click={() => setActivePanel('models')}
          >
            <Bot class="size-5" />
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>Models</Tooltip.Content>
      </Tooltip.Root>
      
      <Tooltip.Root>
        <Tooltip.Trigger asChild let:builder>
          <Button
            variant="ghost"
            size="icon"
            class="rounded-lg bg-muted={$activePanel === 'api'}"
            aria-label="API"
            builders={[builder]}
            on:click={() => setActivePanel('api')}
          >
            <CodeXML class="size-5" />
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>API</Tooltip.Content>
      </Tooltip.Root>
      
      <Tooltip.Root>
        <Tooltip.Trigger asChild let:builder>
          <Button
            variant="ghost"
            size="icon"
            class="rounded-lg bg-muted={$activePanel === 'documentation'}"
            aria-label="Documentation"
            builders={[builder]}
            on:click={() => setActivePanel('documentation')}
          >
            <Book class="size-5" />
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>Documentation</Tooltip.Content>
      </Tooltip.Root>
      
      <Tooltip.Root>
        <Tooltip.Trigger asChild let:builder>
          <Button
            variant="ghost"
            size="icon"
            class="rounded-lg bg-muted={$activePanel === 'settings'}"
            aria-label="Settings"
            builders={[builder]}
            on:click={() => setActivePanel('settings')}
          >
            <Settings2 class="size-5" />
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>Settings</Tooltip.Content>
      </Tooltip.Root>
    </nav>
    <nav class="mt-auto grid gap-1 p-2">
      <Tooltip.Root>
        <Tooltip.Trigger asChild let:builder>
          <Button
            variant="ghost"
            size="icon"
            class="mt-auto rounded-lg bg-muted={$activePanel === 'help'}"
            aria-label="Help"
            builders={[builder]}
            on:click={() => setActivePanel('help')}
          >
            <LifeBuoy class="size-5" />
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>Help</Tooltip.Content>
      </Tooltip.Root>
      <Tooltip.Root>
        <Tooltip.Trigger asChild let:builder>
          <Button
            variant="ghost"
            size="icon"
            class="mt-auto rounded-lg"
            aria-label="Account"
            builders={[builder]}
          >
            <SquareUser class="size-5" />
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content side="right" sideOffset={5}>Account</Tooltip.Content>
      </Tooltip.Root>
    </nav>
  </aside>