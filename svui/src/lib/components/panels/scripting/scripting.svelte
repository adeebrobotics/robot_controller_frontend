<script lang="ts">
    import { Badge } from "$lib/components/ui/badge/index.js";
    import { Button } from "$lib/components/ui/button/index.js";
    import { Textarea } from "$lib/components/ui/textarea/index.js";
    import { Play, Save, Square } from '@lucide/svelte';
    
    import { logger } from '$lib/utils/logger';
    import { onMount, onDestroy } from 'svelte';
    import { base } from '$app/paths';
    // import { useConsoleStore } from '$lib/stores/console';

    // const consoleStore = useConsoleStore();
    let scriptFrame: HTMLIFrameElement;
    
    // Construct pyscript path with base path
    const pyscriptUrl = `${base}/pyscript/index.html`;
    
    // Reactive state for script execution
    let isRunning = $state(false);
    let stopFlag = $state(true);
    let outputMessages = $state<string[]>([]);

    // Handle messages from iframe
    const handleMessage = (event: MessageEvent) => {
      const { type, content, level, stop_flag, timestamp, source } = event.data;
      
      switch (type) {
        case 'pyscript-output':
          console.log('[PyScript Output]', content);
          
          // Forward to Svelte logger
          if (level === 'error') {
            logger.error(`[PyScript] ${content}`);
          } else {
            logger.info(`[PyScript] ${content}`);
          }
          
          // Store messages
          outputMessages = [...outputMessages, content];
          break;
          
        case 'pyscript-started':
          console.log('[PyScript] Script started from iframe', { timestamp, source });
          logger.info('[PyScript] Script execution started');
          isRunning = true;
          stopFlag = false;
          break;
          
        case 'pyscript-stopped':
          console.log('[PyScript] Script stopped from iframe', { timestamp, source });
          logger.info('[PyScript] Script execution stopped');
          isRunning = false;
          stopFlag = true;
          break;
          
        case 'pyscript-completed':
          console.log('[PyScript] Script completed from iframe', { timestamp, source });
          logger.info('[PyScript] Script execution completed');
          isRunning = false;
          stopFlag = true;
          break;
          
        case 'pyscript-status':
          console.log('[PyScript] Status update from iframe', { stop_flag, timestamp });
          stopFlag = stop_flag;
          isRunning = !stop_flag;
          break;
          
        case 'pyscript-error':
          console.error('[PyScript] Error from iframe', event.data);
          logger.error(`[PyScript] ${event.data.error}`);
          break;
      }
    };
    
    // Control functions to send commands to iframe
    const startScript = () => {
      if (scriptFrame && scriptFrame.contentWindow) {
        console.log('[Svelte] Sending start command to iframe');
        scriptFrame.contentWindow.postMessage({
          type: 'command',
          action: 'start'
        }, '*');
        logger.info('[Svelte] Start command sent to PyScript iframe');
      } else {
        logger.error('[Svelte] Script frame not ready');
      }
    };
    
    const stopScript = () => {
      if (scriptFrame && scriptFrame.contentWindow) {
        console.log('[Svelte] Sending stop command to iframe');
        scriptFrame.contentWindow.postMessage({
          type: 'command',
          action: 'stop'
        }, '*');
        logger.info('[Svelte] Stop command sent to PyScript iframe');
      } else {
        logger.error('[Svelte] Script frame not ready');
      }
    };
    
    const setStopFlag = (value: boolean) => {
      if (scriptFrame && scriptFrame.contentWindow) {
        console.log('[Svelte] Setting stop_flag in iframe:', value);
        scriptFrame.contentWindow.postMessage({
          type: 'set-flag',
          name: 'stop_flag',
          value: value
        }, '*');
        logger.info(`[Svelte] stop_flag set to ${value} in PyScript iframe`);
      } else {
        logger.error('[Svelte] Script frame not ready');
      }
    };

    // Setup and cleanup message listener
    onMount(() => {
      console.log('[Svelte] Scripting panel mounted');
      logger.info('[Svelte] ARC Script Editor initialized');
      window.addEventListener('message', handleMessage);
    });

    onDestroy(() => {
      console.log('[Svelte] Scripting panel unmounting');
      window.removeEventListener('message', handleMessage);
    });
</script>

<div class="bg-muted/50 relative w-full flex h-full flex-col rounded-xl p-4">
    <Badge variant={isRunning ? "default" : "outline"} class="absolute right-3 top-3">
      {isRunning ? "Running" : "Ready"}
    </Badge>
    
    <div class="mb-4 w-full">
        <h3 class="text-lg font-medium">ARC Script Editor</h3>
        <p class="text-sm text-muted-foreground">Write and execute robot control scripts</p>
    </div>
    
    <div class="iframe-container">
      <iframe src={pyscriptUrl} class="iframe" bind:this={scriptFrame} title="ARC Script Editor"></iframe>
    </div>
     
    <!-- External control buttons for iframe -->
    <div class="flex justify-end gap-2 mt-4">
        <Button variant="outline" onclick={stopScript} disabled={!isRunning}>
            <Square class="size-4 mr-2" />
            Stop
        </Button>
        <Button onclick={startScript} disabled={isRunning}>
            <Play class="size-4 mr-2" />
            Run Script
        </Button>
    </div>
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
