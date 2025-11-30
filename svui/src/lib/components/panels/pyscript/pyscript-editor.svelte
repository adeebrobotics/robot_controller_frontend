<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { logger } from '$lib/utils/logger';
  import type {} from '$lib/types/pyscript';
  import { Button } from '$lib/components/ui/button/index.js';
  import { Badge } from '$lib/components/ui/badge/index.js';
  import { Card, CardHeader, CardContent } from '$lib/components/ui/card/index.js';
  import { Play, Square, Trash2 } from '@lucide/svelte';
  
  // Props for customization
  interface Props {
    scriptSrc: string;
    configPath: string;
    editorId?: string;
    scriptId?: string;
    envName?: string;
  }
  
  let {
    scriptSrc,
    configPath,
    editorId = 'editor',
    scriptId = 'client-script',
    envName = 'arc_env'
  }: Props = $props();
  
  // Reactive state variables
  let isRunning = $state(false);
  let stopFlag = $state(true);
  let statusInfo = $state<any>({ stop_flag: true, init_done: false });
  
  // Handle messages from PyScript
  const handleMessage = (event: MessageEvent) => {
    const { type, content, level, stop_flag, timestamp, source } = event.data;
    
    switch (type) {
      case 'pyscript-output':
        // Forward to console
        console.log('[PyScript Output]', content);
        
        // Forward to Svelte logger
        if (level === 'error') {
          logger.error(`[PyScript] ${content}`);
        } else {
          logger.info(`[PyScript] ${content}`);
        }
        break;
        
      case 'pyscript-started':
        console.log('[PyScript] Script started', { timestamp, source });
        logger.info('[PyScript] Script execution started');
        isRunning = true;
        stopFlag = false;
        break;
        
      case 'pyscript-stopped':
        console.log('[PyScript] Script stopped', { timestamp, source });
        logger.info('[PyScript] Script execution stopped');
        isRunning = false;
        stopFlag = true;
        break;
        
      case 'pyscript-completed':
        console.log('[PyScript] Script completed', { timestamp, source });
        logger.info('[PyScript] Script execution completed');
        isRunning = false;
        stopFlag = true;
        break;
        
      case 'pyscript-status':
        console.log('[PyScript] Status update', { stop_flag, timestamp });
        statusInfo = { ...statusInfo, stop_flag };
        stopFlag = stop_flag;
        break;
        
      case 'pyscript-error':
        console.error('[PyScript] Error', event.data);
        logger.error(`[PyScript] ${event.data.error}`);
        break;
    }
  };
  
  // Button handlers for programmatic control
  const handleStart = () => {
    console.log('[Svelte] Starting PyScript via programmatic control');
    if (window.pyscriptStart) {
      const result = window.pyscriptStart();
      if (result) {
        logger.info('[Svelte] PyScript start command sent');
      } else {
        logger.error('[Svelte] Failed to start PyScript');
      }
    } else {
      logger.error('[Svelte] pyscriptStart function not available');
    }
  };
  
  const handleStop = () => {
    console.log('[Svelte] Stopping PyScript via programmatic control');
    if (window.pyscriptStop) {
      window.pyscriptStop();
      logger.info('[Svelte] PyScript stop command sent');
    } else {
      logger.error('[Svelte] pyscriptStop function not available');
    }
  };
  
  const clearOutput = () => {
    // Clear the mpy-editor output
    const editorOutput = document.querySelector(`#${editorId} .mpy-editor-output`);
    if (editorOutput) {
      editorOutput.innerHTML = '';
      logger.info('[Svelte] Output cleared');
    }
  };
  
  // Setup and cleanup
  onMount(() => {
    console.log('[Svelte] PyScript editor component mounted');
    logger.info('[Svelte] PyScript editor component initialized');
    
    // Add message listener
    window.addEventListener('message', handleMessage);
    
    // Poll status periodically
    const statusInterval = setInterval(() => {
      if (window.getPyScriptStatus) {
        const status = window.getPyScriptStatus();
        statusInfo = status;
        stopFlag = status.stop_flag;
        isRunning = !status.stop_flag;
      }
    }, 1000);
    
    // Cleanup on destroy
    return () => {
      clearInterval(statusInterval);
    };
  });
  
  onDestroy(() => {
    console.log('[Svelte] PyScript editor component unmounting');
    window.removeEventListener('message', handleMessage);
  });
</script>

<Card class="flex flex-col gap-0">
  <CardHeader>
    <div class="flex items-center justify-between w-full">
      <div class="flex items-center gap-2">
        <span class="text-sm font-medium">PyScript Control Panel</span>
        <Badge variant={isRunning ? "default" : "secondary"}>
          {isRunning ? 'Running' : 'Stopped'}
        </Badge>
        <Badge variant={stopFlag ? "destructive" : "default"}>
          Stop Flag: {stopFlag ? 'True' : 'False'}
        </Badge>
      </div>
      <div class="flex items-center gap-2">
        <Button 
          variant="default" 
          size="sm"
          onclick={handleStart} 
          disabled={isRunning}
        >
          <Play class="size-4" />
          Start
        </Button>
        
        <Button 
          variant="destructive" 
          size="sm"
          onclick={handleStop} 
          disabled={!isRunning}
        >
          <Square class="size-4" />
          Stop
        </Button>
        
        <Button 
          variant="outline" 
          size="sm"
          onclick={clearOutput}
        >
          <Trash2 class="size-4" />
          Clear
        </Button>
      </div>
    </div>
  </CardHeader>

  <CardContent>
    <!-- PyScript Editor Container -->
    <div class="editor-wrapper">
      <div id={editorId} style="display: block; min-height: 400px;"></div>
      <!-- The mpy-editor script tag will be injected by the parent page -->
    </div>
  </CardContent>
</Card>

<style>
  .editor-wrapper {
    width: 100%;
  }

  /* Style .mpy-editor-output class to match the app theme */
  .editor-wrapper :global(.mpy-editor-output) {
    background: hsl(var(--background));
    border: 1px solid hsl(var(--border));
    border-radius: 0.375rem;
    padding: 0.75rem;
    font-family: ui-monospace, monospace;
    font-size: 0.875rem;
    margin-top: 1rem;
    max-height: 400px;
    overflow-y: auto;
  }

  /* Individual output lines */
  .editor-wrapper :global(.mpy-editor-output > div) {
    padding-top: 0.25rem;
    padding-bottom: 0.25rem;
    border-bottom: 1px solid hsl(var(--border) / 0.5);
  }

  .editor-wrapper :global(.mpy-editor-output > div:last-child) {
    border-bottom: none;
  }

  /* Empty state */
  .editor-wrapper :global(.mpy-editor-output:empty) {
    color: hsl(var(--muted-foreground));
    font-style: italic;
    text-align: center;
    padding-top: 2rem;
    padding-bottom: 2rem;
  }

  .editor-wrapper :global(.mpy-editor-output:empty::after) {
    content: 'No output yet...';
  }

  /* Hide the PyScript mpy-editor run button */
  .editor-wrapper :global(.mpy-editor-run-button) {
    display: none !important;
  }
</style>

