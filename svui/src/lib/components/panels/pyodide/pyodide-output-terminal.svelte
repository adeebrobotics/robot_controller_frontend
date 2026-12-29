<script lang="ts">
  import { ScrollArea } from '$lib/components/ui/scroll-area';
  import { Label } from '$lib/components/ui/label';
  
  interface Props {
    output: string;
    height?: number;
  }
  
  let { output, height }: Props = $props();
  
  // Derived state for empty check
  let isEmpty = $derived(output.trim().length === 0);
</script>

<div class="output-terminal" style={height === undefined ? undefined : `height: ${height}px; min-height: 0; max-height: none;`}>
  <div class="output-header">
    <Label class="output-label">Output</Label>
  </div>
  <ScrollArea class="h-full">
    <pre class="output-content" class:text-muted-foreground={isEmpty} class:italic={isEmpty}>{#if isEmpty}(No output yet. Click Run to execute Python code.){:else}{output}{/if}</pre>
  </ScrollArea>
</div>

<style>
  .output-terminal {
    min-height: 150px;
    max-height: 400px;
    border: 2px solid var(--border);
    border-radius: var(--radius);
    background: color-mix(in oklch, var(--muted) 30%, transparent);
    overflow: hidden;
    display: flex;
    box-shadow: inset 0 2px 4px 0 rgb(0 0 0 / 0.05);
  }

  .output-header {
    padding: 0.5rem 1rem;
    border-bottom: 1px solid hsl(var(--border) / 0.5);
    background: hsl(var(--muted) / 0.2);
  }

  .output-terminal :global(.output-label) {
    font-size: 0.875rem;
    font-weight: 500;
    color: hsl(var(--foreground));
  }
  
  :global(.dark) .output-terminal {
    background: color-mix(in oklch, var(--muted) 50%, transparent);
    border-color: color-mix(in oklch, var(--border) 80%, transparent);
    box-shadow: inset 0 2px 8px 0 rgb(0 0 0 / 0.2);
  }
  
  .output-content {
    padding: 1rem;
    margin: 0;
    font-family: ui-monospace, 'SF Mono', 'Cascadia Code', 'Source Code Pro', 'Consolas', 'Liberation Mono', monospace;
    font-size: 0.875rem;
    line-height: 1.6;
    white-space: pre-wrap;
    word-wrap: break-word;
    color: var(--foreground);
    background: var(--background);
  }
  
  :global(.dark) .output-content {
    background: var(--background);
    color: color-mix(in oklch, var(--foreground) 95%, transparent);
  }
</style>
