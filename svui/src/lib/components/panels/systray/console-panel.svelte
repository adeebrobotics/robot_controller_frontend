<script lang="ts">
  import { onMount } from 'svelte';
  import { Button } from '$lib/components/ui/button';
  import { Input } from '$lib/components/ui/input';
  import { pyodideWorkerService } from '$lib/services/pyodideWorker.service';
  import { pythonCompletions } from '$lib/content/python-completions';
  import { Send, Trash2 } from '@lucide/svelte';

  const pythonFiles = [{ url: '/pymodules/arc.py', path: 'arc.py' }];
  const suggestions = pythonCompletions.map((name) => `${name}()`);

  let commandInput = $state('');
  let commandHistory = $state<string[]>([
    'Python console powered by Pyodide. Enter Python code to execute.'
  ]);
  let isProcessing = $state(false);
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
    if (!filteredSuggestions.length) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      activeSuggestion = (activeSuggestion + 1) % filteredSuggestions.length;
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      activeSuggestion = (activeSuggestion - 1 + filteredSuggestions.length) % filteredSuggestions.length;
    } else if (event.key === 'Tab') {
      event.preventDefault();
      acceptSuggestion(filteredSuggestions[activeSuggestion]);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      acceptSuggestion(filteredSuggestions[activeSuggestion]);
    } else if (event.key === 'Escape') {
      activeSuggestion = 0;
    }
  }

  onMount(() => {
    return pyodideWorkerService.subscribeOutput((type, content) => {
      commandHistory = [...commandHistory, type === 'stderr' ? `Error: ${content}` : content];
    });
  });

  $effect(() => {
    commandHistory.length;
    outputElement?.scrollTo({ top: outputElement.scrollHeight });
  });

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    const command = commandInput.trim();
    if (!command || isProcessing) return;

    commandInput = '';
    commandHistory = [...commandHistory, `>>> ${command}`];
    isProcessing = true;

    try {
      const { result, error } = await pyodideWorkerService.asyncRun(`from arc import *\n${command}`, undefined, pythonFiles, true);
      if (error) {
        commandHistory = [...commandHistory, error];
      } else if (result !== undefined && result !== null) {
        commandHistory = [...commandHistory, String(result)];
      }
    } catch (error) {
      commandHistory = [...commandHistory, `Error: ${error instanceof Error ? error.message : String(error)}`];
    } finally {
      isProcessing = false;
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
    {#if isProcessing}
      <div class="text-muted-foreground">Running Python…</div>
    {/if}
  </div>

  <div class="border-t p-2">
    <form onsubmit={handleSubmit} class="relative flex gap-2">
      <Input
        type="text"
        placeholder="Enter Python code…"
        bind:value={commandInput}
        disabled={isProcessing}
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
      <Button type="submit" size="sm" disabled={isProcessing || !commandInput.trim()}>
        <Send class="mr-1 size-4" />
        Run
      </Button>
    </form>
  </div>
</div>
