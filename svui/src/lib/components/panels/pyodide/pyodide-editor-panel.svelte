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

  const LAST_SCRIPT_STORAGE_KEY = 'arc.last-python-script';

  interface ScriptFileHandle {
    name: string;
    getFile(): Promise<File>;
    createWritable(): Promise<{
      write(data: string): Promise<void>;
      close(): Promise<void>;
    }>;
  }

  interface ScriptFilePickerWindow extends Window {
    showOpenFilePicker?: (options?: {
      multiple?: boolean;
      types?: Array<{ description: string; accept: Record<string, string[]> }>;
    }) => Promise<ScriptFileHandle[]>;
    showSaveFilePicker?: (options?: {
      suggestedName?: string;
      types?: Array<{ description: string; accept: Record<string, string[]> }>;
    }) => Promise<ScriptFileHandle>;
  }

  const pythonFileType = {
    description: 'Python script',
    accept: { 'text/x-python': ['.py'] }
  };
  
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
  let fileName = $state('untitled.py');
  let fileInput: HTMLInputElement;
  let activeFileHandle: ScriptFileHandle | null = null;
  let isScriptLoaded = $state(false);
  let persistenceErrorShown = false;
  let output = $state('');
  let isRunning = $state(false);
  let isInitializing = $state(true);
  let isInitialized = $state(false);

  onMount(() => {
    try {
      const savedScript = localStorage.getItem(LAST_SCRIPT_STORAGE_KEY);
      if (savedScript) {
        const parsed: unknown = JSON.parse(savedScript);
        if (
          typeof parsed === 'object' &&
          parsed !== null &&
          'code' in parsed &&
          typeof parsed.code === 'string'
        ) {
          code = parsed.code;
          if ('fileName' in parsed && typeof parsed.fileName === 'string') {
            fileName = parsed.fileName;
          }
        } else {
          throw new Error('Saved script data is invalid');
        }
      } else {
        code = initialCode;
      }
    } catch (error) {
      console.error('Unable to restore the last Python script:', error);
      toast.error('Unable to restore the last script. The default script was loaded.');
      code = initialCode;
    } finally {
      isScriptLoaded = true;
    }
  });

  $effect(() => {
    if (!isScriptLoaded) return;
    try {
      localStorage.setItem(
        LAST_SCRIPT_STORAGE_KEY,
        JSON.stringify({ code, fileName })
      );
    } catch (error) {
      console.error('Unable to save the last Python script:', error);
      if (!persistenceErrorShown) {
        toast.error('Unable to save the last script in this browser.');
        persistenceErrorShown = true;
      }
    }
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

  function isPickerCancelled(error: unknown): boolean {
    return error instanceof DOMException && error.name === 'AbortError';
  }

  function withPythonExtension(name: string): string {
    const trimmed = name.trim();
    if (!trimmed) return 'untitled.py';
    return trimmed.toLowerCase().endsWith('.py') ? trimmed : `${trimmed}.py`;
  }

  async function loadScript(file: File, handle: ScriptFileHandle | null = null) {
    code = await file.text();
    fileName = file.name;
    activeFileHandle = handle;
    toast.success(`Opened ${file.name}`);
  }

  async function handleOpen() {
    const pickerWindow = window as ScriptFilePickerWindow;
    if (!pickerWindow.showOpenFilePicker) {
      fileInput.click();
      return;
    }

    try {
      const [handle] = await pickerWindow.showOpenFilePicker({
        multiple: false,
        types: [pythonFileType]
      });
      if (!handle) return;
      await loadScript(await handle.getFile(), handle);
    } catch (error) {
      if (isPickerCancelled(error)) return;
      const message = error instanceof Error ? error.message : String(error);
      console.error('Unable to open Python script:', error);
      toast.error(`Unable to open script: ${message}`);
    }
  }

  async function handleFileInputChange() {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;

    try {
      await loadScript(file);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('Unable to read Python script:', error);
      toast.error(`Unable to read script: ${message}`);
    }
  }

  async function writeToFile(handle: ScriptFileHandle) {
    const writable = await handle.createWritable();
    await writable.write(code);
    await writable.close();
  }

  function persistCurrentScript() {
    localStorage.setItem(
      LAST_SCRIPT_STORAGE_KEY,
      JSON.stringify({ code, fileName })
    );
  }

  function downloadScript(name: string) {
    const blob = new Blob([code], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleSave(saveAs = false) {
    const pickerWindow = window as ScriptFilePickerWindow;

    try {
      if (!saveAs) {
        if (activeFileHandle) {
          await writeToFile(activeFileHandle);
        }
        persistCurrentScript();
        toast.success(activeFileHandle ? `Saved ${fileName}` : 'Script saved in this browser');
        return;
      }

      if (pickerWindow.showSaveFilePicker) {
        const handle = await pickerWindow.showSaveFilePicker({
          suggestedName: withPythonExtension(fileName),
          types: [pythonFileType]
        });
        await writeToFile(handle);
        activeFileHandle = handle;
        fileName = handle.name;
        toast.success(`Saved ${fileName}`);
        return;
      }

      const fallbackName = saveAs
        ? window.prompt('Save script as', fileName)
        : fileName;
      if (fallbackName === null) return;
      if (/[\\/]/.test(fallbackName)) {
        toast.error('Enter a filename only, without folders.');
        return;
      }

      fileName = withPythonExtension(fallbackName);
      if (saveAs) activeFileHandle = null;
      downloadScript(fileName);
      toast.success(`Downloaded ${fileName}`);
    } catch (error) {
      if (isPickerCancelled(error)) return;
      const message = error instanceof Error ? error.message : String(error);
      console.error('Unable to save Python script:', error);
      toast.error(`Unable to save script: ${message}`);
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

<Card class="flex flex-col gap-0 h-full {className}">
  <CardHeader class="flex-shrink-0">
    <div class="flex items-center justify-between w-full">
      <div class="flex items-center gap-2">
        <Badge variant={statusVariant}>
          {statusText}
        </Badge>
      </div>
      
      <div class="flex items-center gap-2">
        <input
          bind:this={fileInput}
          type="file"
          accept=".py,text/x-python"
          class="hidden"
          onchange={handleFileInputChange}
          aria-label="Choose Python script to open"
        />
        <Button variant="outline" size="sm" onclick={handleOpen}>
          <FolderOpen class="size-4" />
          Open
        </Button>
        <Button variant="outline" size="sm" onclick={() => handleSave()}>
          <Save class="size-4" />
          Save
        </Button>
        <Button variant="outline" size="sm" onclick={() => handleSave(true)}>
          <FilePlus2 class="size-4" />
          Save As
        </Button>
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
