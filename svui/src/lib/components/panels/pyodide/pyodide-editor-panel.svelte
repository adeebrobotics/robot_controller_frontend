<script lang="ts">
  import { Card, CardHeader, CardContent } from '$lib/components/ui/card';
  import { Button } from '$lib/components/ui/button';
  import { Badge } from '$lib/components/ui/badge';
  import { Play, Square, Trash2 } from '@lucide/svelte';
  import PyodideCodeEditor from './pyodide-code-editor.svelte';
  import PyodideOutputTerminal from './pyodide-output-terminal.svelte';
  import { pyodideWorkerService } from '$lib/services/pyodideWorker.service';
  
  const defaultPythonCode = `import sys
print("Hello from Pyodide!")
print(f"Python version: {sys.version}")

# Try some math
import math
result = math.sqrt(144)
print(f"Square root of 144 is {result}")

# Import a custom Python file from static/pyscript/
# Uncomment to test:
# import arc
# print(arc)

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
  
  // State
  let code = $state(initialCode);
  let output = $state('');
  let isRunning = $state(false);
  let isInitializing = $state(false);
  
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
  
  // Event handlers
  async function handleRun() {
    if (isRunning) return;
    
    isRunning = true;
    isInitializing = true;
    output = 'Initializing Pyodide...\n';
    
    try {
      const startTime = performance.now();
      const { result, error } = await pyodideWorkerService.asyncRun(
        code, 
        {}, 
        files
      );
      
      const duration = ((performance.now() - startTime) / 1000).toFixed(2);
      isInitializing = false;
      
      if (error) {
        output += `\nError: ${error}\n`;
      } else if (result !== undefined) {
        output += `\n=> ${result}\n`;
      }
      output += `\nExecution time: ${duration}s\n`;
    } catch (err) {
      isInitializing = false;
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
  
  // Setup output callback
  $effect(() => {
    pyodideWorkerService.setOutputCallback((type, content) => {
      output += content;
    });
    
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
          disabled={isInitializing}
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
