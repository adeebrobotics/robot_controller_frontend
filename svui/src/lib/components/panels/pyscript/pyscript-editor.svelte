<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { logger } from '$lib/utils/logger';
  import { pyscriptService, type PyScriptStatus } from '$lib/services/pyscript.service';
  import { DEFAULT_PYSCRIPT_PATH } from '$lib/config/pyscript.config';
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
    scriptTxt?: string;
    scriptPath?: string;
    envName?: string;
  }
  
  let {
    scriptSrc,
    configPath,
    editorId = 'editor',
    scriptId = 'client-script',
    scriptTxt = 'print("Editor script loaded and ready")',
    scriptPath = DEFAULT_PYSCRIPT_PATH,
    envName = 'arc_env'
  }: Props = $props();
  
  // Reactive state variables (pure event-driven, no polling)
  let isRunning = $state(false);
  let status = $state<PyScriptStatus | null>(null);
  let isPyScriptReady = $state(false);
  
  // Store unsubscribe functions
  let unsubscribers: Array<() => void> = [];
  
  // Handle PyScript events
  onMount(async () => {
    logger.info('[PyScriptEditor] Component mounted');
    
    // Subscribe to all relevant PyScript events FIRST
    const unsub = pyscriptService.onAll({
      'pyscript:ready': () => {
        logger.info('[PyScriptEditor] PyScript ready');
        isPyScriptReady = true;
        
        // Get initial status
        const initialStatus = pyscriptService.getStatus();
        if (initialStatus) {
          status = initialStatus;
          isRunning = initialStatus.isRunning;
        }
      },
      
      'pyscript:started': (event) => {
        logger.info('[PyScriptEditor] Script started', event.detail);
        isRunning = true;
        
        // Update status
        const newStatus = pyscriptService.getStatus();
        if (newStatus) status = newStatus;
      },
      
      'pyscript:stopped': (event) => {
        logger.info('[PyScriptEditor] Script stopped', event.detail);
        isRunning = false;
        
        // Update status
        const newStatus = pyscriptService.getStatus();
        if (newStatus) status = newStatus;
      },
      
      'pyscript:completed': (event) => {
        logger.info('[PyScriptEditor] Script completed', event.detail);
        isRunning = false;
        
        // Update status
        const newStatus = pyscriptService.getStatus();
        if (newStatus) status = newStatus;
      },
      
      'pyscript:output': (event) => {
        const { content, level } = event.detail;
        
        // Log based on level
        switch (level) {
          case 'error':
            logger.error(`[PyScript] ${content}`);
            break;
          case 'warning':
            logger.warn(`[PyScript] ${content}`);
            break;
          case 'debug':
            logger.debug(`[PyScript] ${content}`);
            break;
          default:
            logger.info(`[PyScript] ${content}`);
        }
      },
      
      'pyscript:error': (event) => {
        const { error, stack } = event.detail;
        logger.error('[PyScript Error]', error);
        if (stack) {
          logger.error('[PyScript Stack]', stack);
        }
        
        // Stop running state on error
        isRunning = false;
        const newStatus = pyscriptService.getStatus();
        if (newStatus) status = newStatus;
      },
      
      'pyscript:status-changed': (event) => {
        logger.debug('[PyScriptEditor] Status changed', event.detail);
        status = event.detail;
        isRunning = event.detail.isRunning;
      }
    });
    
    unsubscribers.push(unsub);
    
    // Now load the script after events are subscribed
    try {
      logger.info('[PyScriptEditor] Loading script from:', scriptPath);
      
      // Wait for PyScript to be ready
      await pyscriptService.waitForReady();
      
      // Check if already ready (event fired before subscription)
      if (pyscriptService.ready) {
        logger.info('[PyScriptEditor] PyScript already ready');
        isPyScriptReady = true;
        
        // Get initial status
        const initialStatus = pyscriptService.getStatus();
        if (initialStatus) {
          status = initialStatus;
          isRunning = initialStatus.isRunning;
        }
      }
      
      // Fetch the script file
      const response = await fetch(scriptPath);
      if (!response.ok) {
        throw new Error(`Failed to fetch script: ${response.statusText}`);
      }
      
      const code = await response.text();
      logger.info('[PyScriptEditor] Script loaded, length:', code.length);
      
      // Set the script via PyScript service
      pyscriptService.setScript(code);
      
      // Update the script element textContent for display
      const scriptElement = document.getElementById(scriptId);
      if (scriptElement) {
        scriptElement.textContent = code;
      }
      
      logger.info('[PyScriptEditor] Script set successfully');
    } catch (error) {
      logger.error('[PyScriptEditor] Failed to load script:', error);
      pyscriptService.setScript(scriptTxt);
      const scriptElement = document.getElementById(scriptId);
      if (scriptElement) {
        scriptElement.textContent = scriptTxt;
      }
    }
  });
  
  onDestroy(() => {
    // Clean up all subscriptions
    unsubscribers.forEach(unsub => unsub());
    unsubscribers = [];
    
    logger.info('[PyScriptEditor] Component unmounted');
  });
  
  // Button handlers - use direct API calls
  const handleToggle = () => {
    if (!isPyScriptReady) {
      logger.warn('[PyScriptEditor] PyScript not ready yet');
      return;
    }
    
    if (isRunning) {
      logger.info('[PyScriptEditor] Stopping script via button');
      pyscriptService.stop();
    } else {
      logger.info('[PyScriptEditor] Starting script via button');
      pyscriptService.start();
    }
  };
  
  const clearOutput = () => {
    const editorOutput = document.querySelector(`#${editorId} .mpy-editor-output`);
    if (editorOutput) {
      editorOutput.innerHTML = '';
      logger.info('[PyScriptEditor] Output cleared');
    }
  };
  
  const handleForceStop = () => {
    logger.warn('[PyScriptEditor] Force stopping script via button');
    pyscriptService.forceStop();
  };
</script>

<Card class="flex flex-col gap-0 h-full">
  <CardHeader class="flex-shrink-0">
    <div class="flex items-center justify-between w-full">
      <div class="flex items-center gap-2">
        <Badge variant={isRunning ? "default" : "secondary"}>
          {isRunning ? 'Running' : 'Stopped'}
        </Badge>
        
        {#if !isPyScriptReady}
          <Badge variant="outline">Initializing...</Badge>
        {/if}
      </div>
      
      <div class="flex items-center gap-2">
        <Button 
          variant={isRunning ? "destructive" : "default"}
          size="sm"
          onclick={handleToggle}
          disabled={!isPyScriptReady}
        >
          {#if isRunning}
            <Square class="size-4" />
            Stop
          {:else}
            <Play class="size-4" />
            Start
          {/if}
        </Button>
        
        <!-- <Button 
          variant="destructive" 
          size="sm"
          onclick={handleForceStop}
          title="Force stop (terminates worker)"
        >
          Force Stop
        </Button> -->
        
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

  <CardContent class="flex-1 min-h-0 overflow-auto">
    <!-- PyScript Editor Container -->
    <div class="editor-wrapper h-full">
      <!-- Bridge script: Provides window.pyscript API -->
      <script type="mpy" src="/pyscript/bridge.py" env={envName} id="bridge-script"></script>
      
      <!-- Init script: Setup environment -->
      <script type="mpy-editor" config={configPath} env={envName} src={scriptSrc} setup id="init-script"></script>
      
      <!-- Editor container -->
      <div id={editorId} style="display: block; min-height: 300px; height: 100%;"></div>
      
      <!-- User editor: Worker mode for non-blocking execution -->
      <script type="mpy-editor" env={envName} target={editorId} id={scriptId} name="arc-editor-worker" worker>

        {scriptTxt}
      </script>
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
  
  /* Editor disabled state */
  .editor-wrapper :global(.editor-disabled) {
    opacity: 0.6;
    pointer-events: none;
  }
</style>
