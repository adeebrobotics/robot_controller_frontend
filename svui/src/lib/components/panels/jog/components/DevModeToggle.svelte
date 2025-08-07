<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { Badge } from '$lib/components/ui/badge';

  let mockMode = $state(true);

  function toggleMode() {
    mockMode = !mockMode;
    console.log(`Development mode: ${mockMode ? 'Mock' : 'Live'}`);
    // TODO: Connect to jog integration service when implemented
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