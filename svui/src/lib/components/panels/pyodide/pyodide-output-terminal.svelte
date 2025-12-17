<script lang="ts">
  import { ScrollArea } from '$lib/components/ui/scroll-area';
  
  interface Props {
    output: string;
  }
  
  let { output }: Props = $props();
  
  // Derived state for empty check
  let isEmpty = $derived(output.trim().length === 0);
</script>

<div class="output-terminal">
  <ScrollArea class="h-full">
    <pre class="output-content" class:text-muted-foreground={isEmpty} class:italic={isEmpty}>{#if isEmpty}(No output yet. Click Run to execute Python code.){:else}{output}{/if}</pre>
  </ScrollArea>
</div>

<style>
  .output-terminal {
    min-height: 150px;
    max-height: 400px;
    border: 1px solid hsl(var(--border));
    border-radius: calc(var(--radius) - 2px);
    background: hsl(var(--muted) / 0.5);
    overflow: hidden;
  }
  
  .output-content {
    padding: 1rem;
    margin: 0;
    font-family: ui-monospace, 'SF Mono', 'Cascadia Code', 'Consolas', monospace;
    font-size: 0.875rem;
    line-height: 1.5;
    white-space: pre-wrap;
    word-wrap: break-word;
    color: hsl(var(--foreground));
  }
</style>
