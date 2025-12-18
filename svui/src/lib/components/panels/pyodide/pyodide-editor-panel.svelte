<script lang="ts">
  import { Card, CardHeader, CardContent } from '$lib/components/ui/card';
  import { Button } from '$lib/components/ui/button';
  import { Badge } from '$lib/components/ui/badge';
  import { Play, Square, Trash2 } from '@lucide/svelte';
  import PyodideCodeEditor from './pyodide-code-editor.svelte';
  import PyodideOutputTerminal from './pyodide-output-terminal.svelte';
  import { pyodideWorkerService } from '$lib/services/pyodideWorker.service';
  
  const defaultPythonCode = `# Python controller controleler script here
import arc
print(arc.server)

result`;

  interface Props {
    initialCode?: string;
    files?: Array<{ url: string; path: string }>;
    class?: string;
  }
  
  let { 
    initialCode = defaultPythonCode,
    files = [],
    class: className = ''
  }: Props = $props();
  
  // State - initialize with prop value, updates when prop changes
  let code = $state('');
  
  // Sync code with initialCode prop
  $effect(() => {
    code = initialCode;
  });
  let output = $state('');
  let isRunning = $state(false);
  let isInitializing = $state(true);
  let isInitialized = $state(false);
  
  // Derived
  let statusVariant = $derived<'outline' | 'default' | 'secondary'>(
    isInitializing ? 'outline' :
    isRunning ? 'default' : 
    'secondary'
  );
  
  let statusText = $derived(
    isInitializing ? 'Initializing...' :
    isRunning ? 'Running' : 
    'Ready'
  );
  
  // Initialize Pyodide on component mount
  async function initializePyodide() {
    if (isInitialized) return;
    
    isInitializing = true;
    output = 'Initializing Pyodide...\n';
    
    try {
      // Run a minimal Python script to trigger initialization
      const { error } = await pyodideWorkerService.asyncRun(
        'print("Pyodide ready")',
        {},
        files
      );
      
      if (error) {
        output += `\nInitialization error: ${error}\n`;
      } else {
        output += 'Pyodide initialized successfully.\n';
        isInitialized = true;
      }
    } catch (err) {
      output += `\nInitialization failed: ${err}\n`;
    } finally {
      isInitializing = false;
    }
  }
  
  // Event handlers
  async function handleRun() {
    if (isRunning || !isInitialized) return;
    
    isRunning = true;
    output += '\n--- Running script ---\n';
    
    try {
      const startTime = performance.now();
      const { result, error } = await pyodideWorkerService.asyncRun(
        code, 
        {}, 
        files
      );
      
      const duration = ((performance.now() - startTime) / 1000).toFixed(2);
      
      if (error) {
        output += `\nError: ${error}\n`;
      } else if (result !== undefined) {
        output += `\n=> ${result}\n`;
      }
      output += `\nExecution time: ${duration}s\n`;
    } catch (err) {
      output += `\nUnexpected error: ${err}\n`;
    } finally {
      isRunning = false;
    }
  }
  
  function handleStop() {
    pyodideWorkerService.terminate();
    isRunning = false;
    isInitializing = false;
    output += '\n[Worker terminated]\n';
  }
  
  function handleClear() {
    output = '';
  }
  
  // Setup output callback and initialize on mount
  $effect(() => {
    pyodideWorkerService.setOutputCallback((type, content) => {
      output += content;
    });
    
    // Initialize Pyodide when component mounts
    initializePyodide();
    
    return () => {
      pyodideWorkerService.terminate();
    };
  });
</script>

<Card class="flex flex-col gap-0 h-full {className}">
  <CardHeader class="flex-shrink-0">
    <div class="flex items-center justify-between w-full">
      <div class="flex items-center gap-2">
        <Badge variant={statusVariant}>
          {statusText}
        </Badge>
      </div>
      
      <div class="flex items-center gap-2">
        <Button 
          variant={isRunning ? "destructive" : "default"}
          size="sm"
          onclick={isRunning ? handleStop : handleRun}
          disabled={isInitializing || !isInitialized}
        >
          {#if isRunning}
            <Square class="size-4" />
            Stop
          {:else}
            <Play class="size-4" />
            Run
          {/if}
        </Button>
        
        <Button 
          variant="outline" 
          size="sm"
          onclick={handleClear}
        >
          <Trash2 class="size-4" />
          Clear
        </Button>
      </div>
    </div>
  </CardHeader>

  <CardContent class="flex-1 min-h-0 flex flex-col gap-4 overflow-hidden">
    <PyodideCodeEditor bind:code />
    <PyodideOutputTerminal {output} />
  </CardContent>
</Card>
