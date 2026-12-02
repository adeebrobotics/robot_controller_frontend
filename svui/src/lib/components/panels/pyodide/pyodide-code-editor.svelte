<script lang="ts">
  import { onMount } from 'svelte';
  import { browser } from '$app/environment';
  
  interface Props {
    code: string;
  }
  
  let { code = $bindable('') }: Props = $props();
  
  let CodeMirror: any = $state(null);
  let python: any = $state(null);
  let editorLoaded = $state(false);
  
  onMount(async () => {
    if (!browser) return;
    
    const [cmModule, pythonModule] = await Promise.all([
      import('svelte-codemirror-editor'),
      import('@codemirror/lang-python')
    ]);
    
    CodeMirror = cmModule.default;
    python = pythonModule.python;
    editorLoaded = true;
  });
</script>

<div class="editor-container">
  {#if browser && editorLoaded && CodeMirror}
    <CodeMirror bind:value={code} lang={python()} lineWrapping={true} />
  {:else}
    <div class="editor-loading">
      <span class="text-muted-foreground">Loading editor...</span>
    </div>
  {/if}
</div>

<style>
  .editor-container {
    min-height: 300px;
    border: 1px solid hsl(var(--border));
    border-radius: calc(var(--radius) - 2px);
    overflow: hidden;
    overflow-y: auto;
  }
  
  .editor-container :global(.cm-editor) {
    height: 100%;
    min-height: 300px;
    font-size: 0.875rem;
    background: hsl(var(--background));
    color: hsl(var(--foreground));
    overflow-y: auto;
  }
  
  .editor-container :global(.cm-gutters) {
    background: #f0f0f0;
    border-right: 1px solid hsl(var(--border));
  }
  
  .editor-container :global(.cm-activeLineGutter) {
    background: hsl(var(--accent));
  }
  
  .editor-loading {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 300px;
    background: hsl(var(--muted) / 0.3);
    border-radius: calc(var(--radius) - 2px);
  }
</style>
