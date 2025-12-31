<script lang="ts">
  import { ScrollArea } from '$lib/components/ui/scroll-area';
  import { Label } from '$lib/components/ui/label';
  
  interface Props {
    output: string;
  }
  
  let { output }: Props = $props();
  
  // Derived state for empty check
  let isEmpty = $derived(output.trim().length === 0);
</script>

<div class="output-terminal">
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
    border: 2px solid hsl(var(--border));
    border-radius: var(--radius);
    background: hsl(var(--muted) / 0.3);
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
    background: hsl(var(--muted) / 0.5);
    border-color: hsl(var(--border) / 0.8);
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
    color: hsl(var(--foreground));
    background: hsl(0 0% 98%);
  }
  
  :global(.dark) .output-content {
    background: hsl(220 13% 13%);
    color: hsl(var(--foreground) / 0.95);
  }
</style>
