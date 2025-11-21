<script lang="ts">
    import { Badge } from "$lib/components/ui/badge/index.js";
    import { Button } from "$lib/components/ui/button/index.js";
    import { Textarea } from "$lib/components/ui/textarea/index.js";
    import { Play, Save } from '@lucide/svelte';
    
    import { logger } from '$lib/utils/logger';
    import { onMount, onDestroy } from 'svelte';
    import { base } from '$app/paths';
    // import { useConsoleStore } from '$lib/stores/console';

    // const consoleStore = useConsoleStore();
    let scriptFrame;
    
    // Construct pyscript path with base path
    const pyscriptUrl = `${base}/pyscript/index.html`;

    // Handle messages from iframe
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'pyscript-output') {
        console.log("pyscript-output:", event.data.content);
        // consoleStore.append(event.data.content);
      }
    };

    // Setup and cleanup message listener
    onMount(() => {
      window.addEventListener('message', handleMessage);
    });

    onDestroy(() => {
      window.removeEventListener('message', handleMessage);
    });
</script>

<div class="bg-muted/50 relative w-full flex h-full flex-col rounded-xl p-4">
    <!-- <Badge variant="outline" class="absolute right-3 top-3">Scripting</Badge> -->
    
    <div class="mb-4 w-full">
        <h3 class="text-lg font-medium">ARC Script Editor</h3>
        <p class="text-sm text-muted-foreground">Write and execute robot control scripts</p>
    </div>
    
    <div class="iframe-container">
      <iframe src={pyscriptUrl} class="iframe" bind:this={scriptFrame} title="ARC Script Editor"></iframe>
    </div>
     
    <!-- TODO: Should we use these buttons or the ones in the iframe? -->
    <!-- <div class="flex justify-end gap-2 mt-4" style="display: none;" >
        <Button variant="outline">
            <Save class="size-4 mr-2" />
            Save
        </Button>
        <Button>
            <Play class="size-4 mr-2" />
            Run Script
        </Button>
    </div> -->
</div>

<style>
  .iframe-container {
    flex: 1;
    width: 100%;
    min-height: 0;
  }
  
  .iframe {
    width: 100%;  
    height: 100%;
    border: none;
  }
</style>
