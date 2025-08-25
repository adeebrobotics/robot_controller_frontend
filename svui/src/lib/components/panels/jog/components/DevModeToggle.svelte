<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { Badge } from '$lib/components/ui/badge';

  interface Props {
    onModeChange?: (mockMode: boolean) => void;
  }

  let { onModeChange }: Props = $props();
  let mockMode = $state(false);

  function toggleMode() {
    mockMode = !mockMode;
    console.log(`Development mode: ${mockMode ? 'Mock' : 'Live'}`);
    // Notify parent component of mode change
    if (onModeChange) {
      onModeChange(mockMode);
    }
  }
</script>

<!-- Only show in development -->
{#if import.meta.env.DEV}
  <div class="fixed top-4 right-4 z-50">
    <div class="flex items-center gap-2 bg-background border rounded-lg p-2 shadow-lg">
      <Badge variant={mockMode ? 'secondary' : 'default'}>
        {mockMode ? 'Mock Mode' : 'Live Mode'}
      </Badge>
      <Button size="sm" variant="outline" onclick={toggleMode}>
        Switch to {mockMode ? 'Live' : 'Mock'}
      </Button>
    </div>
  </div>
{/if} 