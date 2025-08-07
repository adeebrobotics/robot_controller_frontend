<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { AlertTriangle, X } from 'lucide-svelte';

  interface Props {
    error: string | null;
    onDismiss?: () => void;
  }

  let { error, onDismiss }: Props = $props();
</script>

{#if error}
  <div class="p-3 bg-destructive/10 border border-destructive rounded-md text-destructive text-sm flex items-start gap-2">
    <AlertTriangle class="w-4 h-4 mt-0.5 flex-shrink-0" />
    <div class="flex-1">
      {error}
    </div>
    {#if onDismiss}
      <Button
        variant="ghost"
        size="sm"
        onclick={onDismiss}
        class="h-6 w-6 p-0 hover:bg-destructive/20"
      >
        <X class="w-3 h-3" />
      </Button>
    {/if}
  </div>
{/if} 