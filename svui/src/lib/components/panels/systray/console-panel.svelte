<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { Button } from '$lib/components/ui/button';
  import { Input } from '$lib/components/ui/input';
  import { pyodideWorkerService } from '$lib/services/pyodideWorker.service';
  import { pythonCompletions } from '$lib/content/python-completions';
  import { getServerInstance } from '$lib/services/api-runtime';
  import { connection } from '$lib/stores/system/connection.svelte';
  import { Send, Trash2 } from '@lucide/svelte';

  let pythonFiles: Array<{ path: string; content: string }> = [];
  const suggestions = pythonCompletions.map((name) => `${name}()`);

  let commandInput = $state('');
  let submittedCommands: string[] = [];
  let historyIndex = -1;
  let historyDraft = '';
  let commandHistory = $state<string[]>([
    'Python console powered by Pyodide. Enter Python code to execute.'
  ]);
  let isProcessing = $state(false);
  let isInitializing = $state(true);
  let initializationStarted = false;
  let commandInputElement: HTMLInputElement | null = $state(null);
  let activeSuggestion = $state(0);
  let filteredSuggestions = $derived.by(() => {
    const match = commandInput.match(/[\w.]+$/)?.[0]?.toLowerCase() ?? '';
    if (match.length < 2) return [];
    return suggestions.filter((item) => item.toLowerCase().startsWith(match)).slice(0, 7);
  });
  let outputElement: HTMLDivElement;

  function acceptSuggestion(suggestion: string) {
    const start = commandInput.search(/[\w.]+$/);
    commandInput = `${commandInput.slice(0, start)}${suggestion}`;
    activeSuggestion = 0;
  }

  function handleInputKeydown(event: KeyboardEvent) {
    const hasSuggestions = filteredSuggestions.length > 0;
    if (event.key === 'ArrowDown' && hasSuggestions) {
      event.preventDefault();
      activeSuggestion = (activeSuggestion + 1) % filteredSuggestions.length;
    } else if (event.key === 'ArrowUp' && hasSuggestions) {
      event.preventDefault();
      activeSuggestion = (activeSuggestion - 1 + filteredSuggestions.length) % filteredSuggestions.length;
    } else if (event.key === 'ArrowUp') {
      if (!submittedCommands.length) return;
      event.preventDefault();
      if (historyIndex === -1) historyDraft = commandInput;
      historyIndex = Math.min(historyIndex + 1, submittedCommands.length - 1);
      commandInput = submittedCommands[submittedCommands.length - 1 - historyIndex];
    } else if (event.key === 'ArrowDown') {
      if (historyIndex === -1) return;
      event.preventDefault();
      historyIndex -= 1;
      commandInput = historyIndex === -1 ? historyDraft : submittedCommands[submittedCommands.length - 1 - historyIndex];
    } else if (event.key === 'Tab') {
      if (!hasSuggestions) return;
      event.preventDefault();
      acceptSuggestion(filteredSuggestions[activeSuggestion]);
    } else if (event.key === 'Enter') {
      if (!hasSuggestions) return;
      event.preventDefault();
      acceptSuggestion(filteredSuggestions[activeSuggestion]);
    } else if (event.key === 'Escape') {
      activeSuggestion = 0;
    }
  }

  onMount(() => {
    const unsubscribe = pyodideWorkerService.subscribeOutput((type, content) => {
      commandHistory = [...commandHistory, type === 'stderr' ? `Error: ${content}` : content];
    });
    return unsubscribe;
  });

  async function initializeConsole() {
    try {
      try {
        const scriptResponse = await getServerInstance().scripts.read('arc.py');
        if (!scriptResponse.success) {
          commandHistory = [...commandHistory, `Error: Unable to load shared arc.py: ${scriptResponse.error.message}`];
          return;
        }
        pythonFiles = [{ path: 'arc.py', content: scriptResponse.data }];
        const { error } = await pyodideWorkerService.asyncRun('from arc import *', undefined, pythonFiles, true);
        if (error) commandHistory = [...commandHistory, `Error: ${error}`];
      } catch (error) {
        commandHistory = [...commandHistory, `Error: Console initialization failed: ${error instanceof Error ? error.message : String(error)}`];
      }
    } finally {
      isInitializing = false;
    }
  }

  $effect(() => {
    const connected = connection.isConnected();
    if (connected && !initializationStarted) {
      initializationStarted = true;
      void initializeConsole();
    }
  });

  $effect(() => {
    commandHistory.length;
    outputElement?.scrollTo({ top: outputElement.scrollHeight });
  });

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    const command = commandInput.trim();
    if (!command || isProcessing || isInitializing) return;

    commandInput = '';
    submittedCommands.push(command);
    historyIndex = -1;
    historyDraft = '';
    commandHistory = [...commandHistory, `>>> ${command}`];
    isProcessing = true;

    try {
      // Rebind arc exports in case another panel restarted the shared worker.
      // The worker caches the file, so this does not refetch/reload arc.py.
      const { result, error } = await pyodideWorkerService.asyncRun(
        `from arc import *\n${command}`,
        undefined,
        pythonFiles,
        true
      );
      if (error) {
        commandHistory = [...commandHistory, error];
      } else if (result !== undefined && result !== null) {
        commandHistory = [...commandHistory, String(result)];
      }
    } catch (error) {
      commandHistory = [...commandHistory, `Error: ${error instanceof Error ? error.message : String(error)}`];
    } finally {
      isProcessing = false;
      await tick();
      commandInputElement?.focus();
    }
  }

  function clearConsole() {
    commandHistory = [];
  }
</script>

<div class="flex h-full flex-col overflow-hidden">
  <div class="flex items-center justify-between border-b px-2 py-1">
    <span class="text-sm font-medium">Interactive Python Console</span>
    <Button variant="ghost" size="sm" onclick={clearConsole} aria-label="Clear console">
      <Trash2 class="size-4" />
      Clear
    </Button>
  </div>

  <div bind:this={outputElement} class="flex-1 overflow-auto bg-muted/20 p-2 font-mono text-sm">
    {#each commandHistory as line, i (i)}
      <pre class="mb-1 whitespace-pre-wrap break-words" class:text-blue-500={line.startsWith('>>>')} class:text-red-500={line.startsWith('Error:')}>{line}</pre>
    {/each}
    {#if isInitializing}
      <div class="text-muted-foreground">Initializing Python console…</div>
    {:else if isProcessing}
      <div class="text-muted-foreground">Running Python…</div>
    {/if}
  </div>

  <div class="border-t p-2">
    <form onsubmit={handleSubmit} class="relative flex gap-2">
      <Input
        bind:ref={commandInputElement}
        type="text"
        placeholder="Enter Python code…"
        bind:value={commandInput}
        disabled={isProcessing || isInitializing}
        class="flex-1 font-mono"
        aria-label="Python command"
        onkeydown={handleInputKeydown}
      />
      {#if filteredSuggestions.length > 0}
        <div class="absolute bottom-full left-0 z-20 mb-1 max-h-48 w-[calc(100%-5rem)] overflow-auto rounded-md border bg-popover p-1 shadow-md" role="listbox" aria-label="Python suggestions">
          {#each filteredSuggestions as suggestion, index (suggestion)}
            <button
              type="button"
              class="block w-full rounded px-2 py-1 text-left font-mono text-xs hover:bg-accent"
              class:bg-accent={index === activeSuggestion}
              role="option"
              aria-selected={index === activeSuggestion}
              onclick={() => acceptSuggestion(suggestion)}
            >{suggestion}</button>
          {/each}
        </div>
      {/if}
      <Button type="submit" size="sm" disabled={isProcessing || isInitializing || !commandInput.trim()}>
        <Send class="mr-1 size-4" />
        Run
      </Button>
    </form>
  </div>
</div>
