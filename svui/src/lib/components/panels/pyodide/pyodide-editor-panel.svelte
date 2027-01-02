<script lang="ts">
  import { onMount } from 'svelte';
  import { Card, CardHeader, CardContent } from '$lib/components/ui/card';
  import { Button } from '$lib/components/ui/button';
  import { Badge } from '$lib/components/ui/badge';
  import { FilePlus2, FolderOpen, Play, Save, Square, Trash2 } from '@lucide/svelte';
  import PyodideCodeEditor from './pyodide-code-editor.svelte';
  import PyodideOutputTerminal from './pyodide-output-terminal.svelte';
  import { pyodideWorkerService } from '$lib/services/pyodideWorker.service';
  import { toast } from 'svelte-sonner';
  import { getServerInstance } from '$lib/services/api-runtime';
  import { SHORTCUT_ACTION_EVENT, type ShortcutActionDetail } from '$lib/services/shortcut.service';
  
  const defaultPythonCode = `# Python controller controleler script here
import arc
print(arc.server)

result`;
  const DEFAULT_SCRIPT_NAME = 'pack_expo_demo.py';
  const LAST_OPENED_SCRIPT_COOKIE = 'last-python-script';

  interface Props {
    initialCode?: string;
    files?: Array<{ url?: string; path: string; content?: string }>;
    class?: string;
  }
  
  let { 
    initialCode = defaultPythonCode,
    files = [],
    class: className = ''
  }: Props = $props();
  
  // State - initialize with prop value, updates when prop changes
  let code = $state('');
  let fileName = $state('');
  let scriptFiles = $state<string[]>([]);
  let output = $state('');
  let isRunning = $state(false);
  let isInitializing = $state(true);
  let isInitialized = $state(false);
  let outputHeight = $state(190);
  let isResizingOutput = $state(false);

  const MIN_OUTPUT_HEIGHT = 150;
  const MAX_OUTPUT_HEIGHT = 400;

  function setOutputHeight(height: number): void {
    outputHeight = Math.max(MIN_OUTPUT_HEIGHT, Math.min(MAX_OUTPUT_HEIGHT, height));
  }

  function startOutputResize(event: PointerEvent): void {
    const handle = event.currentTarget as HTMLElement;
    const startY = event.clientY;
    const startHeight = outputHeight;
    isResizingOutput = true;
    handle.setPointerCapture(event.pointerId);

    const onMove = (moveEvent: PointerEvent) => {
      // Dragging upward makes the console taller; dragging downward makes it shorter.
      setOutputHeight(startHeight + startY - moveEvent.clientY);
    };

    const onEnd = (endEvent: PointerEvent) => {
      if (handle.hasPointerCapture(endEvent.pointerId)) {
        handle.releasePointerCapture(endEvent.pointerId);
      }
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', onEnd);
      handle.removeEventListener('pointercancel', onEnd);
      isResizingOutput = false;
    };

    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onEnd);
    handle.addEventListener('pointercancel', onEnd);
    event.preventDefault();
  }

  function adjustOutputHeight(amount: number): void {
    setOutputHeight(outputHeight + amount);
  }

  onMount(() => { void refreshScripts(true); });

  onMount(() => {
    const handleShortcut = (event: Event) => {
      const detail = (event as CustomEvent<ShortcutActionDetail>).detail;
      if (detail.action === 'save' && detail.editor === 'arc') {
        void handleSave();
      }
    };
    window.addEventListener(SHORTCUT_ACTION_EVENT, handleShortcut);
    return () => window.removeEventListener(SHORTCUT_ACTION_EVENT, handleShortcut);
  });
  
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

  function withPythonExtension(name: string): string {
    const trimmed = name.trim();
    if (!trimmed) return '';
    return trimmed.toLowerCase().endsWith('.py') ? trimmed : `${trimmed}.py`;
  }

  function getLastOpenedScript(): string | undefined {
    const cookie = document.cookie.split('; ').find((entry) => entry.startsWith(`${LAST_OPENED_SCRIPT_COOKIE}=`));
    if (!cookie) return;
    try {
      const value = decodeURIComponent(cookie.slice(LAST_OPENED_SCRIPT_COOKIE.length + 1));
      return value || undefined;
    } catch {
      return;
    }
  }

  function rememberOpenedScript(name: string): void {
    document.cookie = `${LAST_OPENED_SCRIPT_COOKIE}=${encodeURIComponent(name)}; Max-Age=31536000; Path=/; SameSite=Lax`;
  }

  async function refreshScripts(selectDefault = false) {
    const response = await getServerInstance().scripts.list();
    if (!response.success) throw new Error(response.error?.message || 'Unable to list scripts');
    scriptFiles = response.data ?? [];
    if (selectDefault) {
      const remembered = getLastOpenedScript();
      const rememberedScript = remembered && scriptFiles.find((script) => script.toLowerCase() === remembered.toLowerCase());
      const defaultScript = scriptFiles.find((script) => script.toLowerCase() === DEFAULT_SCRIPT_NAME);
      const scriptToOpen = rememberedScript ?? defaultScript;
      if (scriptToOpen) {
        await selectScript(scriptToOpen);
      } else {
        fileName = '';
        code = initialCode;
        toast.error(`${DEFAULT_SCRIPT_NAME} was not found in the Python scripts folder.`);
      }
    }
  }

  async function selectScript(name: string) {
    if (!name) { fileName = ''; code = initialCode; return; }
    try {
      const response = await getServerInstance().scripts.read(name);
      if (!response.success || response.data === undefined) throw new Error(response.error?.message || 'Unable to open script');
      fileName = name;
      code = response.data;
      rememberOpenedScript(name);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  }

  async function handleSave(saveAs = false) {
    try {
      const targetName = saveAs ? withPythonExtension(window.prompt('Save script as', fileName || 'untitled.py') ?? '') : fileName;
      if (!targetName) return;
      if (/[\\/]/.test(targetName)) { toast.error('Enter a filename only, without folders.'); return; }
      if (!saveAs && !fileName) { toast.error('Choose a script before saving. Use Save As to create one.'); return; }
      const response = await getServerInstance().scripts.save(targetName, code);
      if (!response.success) throw new Error(response.error?.message || 'Unable to save script');
      fileName = targetName;
      rememberOpenedScript(targetName);
      await refreshScripts();
      toast.success(`Saved ${fileName}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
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

<Card class="flex min-w-0 flex-col gap-0 h-full py-0.5 {className}">
  <CardHeader class="shrink-0 space-y-0 px-3 py-0.5 sm:px-4" style="row-gap: 2px; column-gap: 0.25rem;">
    <div class="flex items-center justify-between gap-2">
      <label for="python-script-select" class="text-sm font-medium">Open Python Script</label>
      <Badge variant={statusVariant}>{statusText}</Badge>
    </div>

    <div class="relative w-full min-w-0">
      <FolderOpen class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <select id="python-script-select" class="h-7 w-full min-w-0 appearance-none rounded-md border bg-background px-10 text-center text-sm" value={fileName} onchange={(event) => selectScript(event.currentTarget.value)} aria-label="Select Python script">
          <option value="">Select script</option>
          {#each scriptFiles as script}
            <option value={script}>{script}</option>
          {/each}
      </select>
    </div>

    <div class="flex flex-wrap items-center gap-1">
      <Button variant="outline" size="sm" class="h-7 px-2 text-xs" onclick={() => handleSave()}>
        <Save class="size-4" /> Save
      </Button>
      <Button variant="outline" size="sm" class="h-7 px-2 text-xs" onclick={() => handleSave(true)}>
        <FilePlus2 class="size-4" /> Save As
      </Button>
      <Button
        variant={isRunning ? "destructive" : "default"}
        size="sm"
        class="h-7 px-2 text-xs"
        onclick={isRunning ? handleStop : handleRun}
        disabled={isInitializing || !isInitialized}
      >
        {#if isRunning}<Square class="size-4" /> Stop{:else}<Play class="size-4" /> Run{/if}
      </Button>
      <Button variant="outline" size="sm" class="h-7 px-2 text-xs" onclick={handleClear}>
        <Trash2 class="size-4" /> Clear
      </Button>
    </div>
  </CardHeader>

  <CardContent class="flex min-h-0 min-w-0 flex-1 flex-col gap-1 overflow-hidden px-3 pb-2 sm:px-4 sm:pb-3 {isResizingOutput ? 'select-none' : ''}">
    <PyodideCodeEditor bind:code />
    <button
      type="button"
      class="flex h-2 shrink-0 cursor-row-resize items-center justify-center rounded-sm border-0 bg-transparent p-0 text-muted-foreground/50 hover:bg-accent hover:text-foreground"
      onpointerdown={startOutputResize}
      onkeydown={(event) => {
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          adjustOutputHeight(20);
        } else if (event.key === 'ArrowDown') {
          event.preventDefault();
          adjustOutputHeight(-20);
        }
      }}
      aria-label="Resize console"
    >
      <span class="h-0.5 w-10 rounded-full bg-current"></span>
    </button>
    <PyodideOutputTerminal {output} height={outputHeight} />
  </CardContent>
</Card>
