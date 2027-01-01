<script lang="ts">
  import { onMount } from 'svelte';
  import { browser } from '$app/environment';
  import { pythonCompletions } from '$lib/content/python-completions';
  
  interface Props {
    code: string;
  }
  
  let { code = $bindable('') }: Props = $props();
  
  let CodeMirror: any = $state(null);
  let python: any = $state(null);
  let editorLoaded = $state(false);
  let extensions = $state<any[]>([]);
  
  onMount(async () => {
    if (!browser) return;
    
    const [cmModule, pythonModule, autocompleteModule] = await Promise.all([
      import('svelte-codemirror-editor'),
      import('@codemirror/lang-python'),
      import('@codemirror/autocomplete')
    ]);
    
    CodeMirror = cmModule.default;
    python = pythonModule.python;
    extensions = [autocompleteModule.autocompletion({
      activateOnTyping: true,
      override: [(context: any) => {
        const word = context.matchBefore(/[\w]*/);
        if (!word || (word.from === word.to && !context.explicit)) return null;
        const query = word.text.toLowerCase();
        const options = pythonCompletions
          .filter((name) => name.toLowerCase().startsWith(query))
          .slice(0, 20)
          .map((label) => ({ label, type: 'function', apply: `${label}()` }));
        return options.length ? { from: word.from, options } : null;
      }]
    })];
    editorLoaded = true;
  });
</script>

<div class="editor-container">
  {#if browser && editorLoaded && CodeMirror}
    <CodeMirror bind:value={code} lang={python()} {extensions} lineWrapping={true} />
  {:else}
    <div class="editor-loading">
      <span class="text-muted-foreground">Loading editor...</span>
    </div>
  {/if}
</div>

<style>
  .editor-container {
    min-height: 300px;
    border: 1px solid var(--border);
    border-radius: calc(var(--radius) - 2px);
    overflow: hidden;
    overflow-y: auto;
  }
  
  .editor-container :global(.cm-editor) {
    height: 100%;
    min-height: 300px;
    font-size: 0.875rem;
    background: var(--background);
    color: var(--foreground);
    overflow-y: auto;
  }
  
  .editor-container :global(.cm-gutters) {
    background: var(--muted);
    color: var(--muted-foreground);
    border-right: 1px solid var(--border);
  }
  
  .editor-container :global(.cm-activeLineGutter) {
    background: var(--accent);
  }
  
  .editor-loading {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 300px;
    background: color-mix(in oklch, var(--muted) 30%, transparent);
    border-radius: calc(var(--radius) - 2px);
  }
</style>
