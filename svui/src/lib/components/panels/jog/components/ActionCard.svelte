<script lang="ts">
  import * as Card from '$lib/components/ui/card';
  import { Button } from '$lib/components/ui/button';

  interface Props {
    isMoving: boolean;
    onZero: () => void;
  }

  let { isMoving, onZero }: Props = $props();
</script>

<Card.Root class="w-full">
  <Card.Header class="pb-2">
    <Card.Title class="text-sm">Actions</Card.Title>
  </Card.Header>
  <Card.Content class="pt-0">
    <!-- Zero Button -->
    <div class="flex justify-center">
      <Button 
        variant="outline" 
        disabled={isMoving}
        onclick={onZero}
        class="w-full max-w-32"
      >
        {#if isMoving}
          <div class="animate-spin h-3 w-3 border-2 border-current border-t-transparent rounded-full"></div>
        {:else}
          Zero
        {/if}
      </Button>
    </div>
  </Card.Content>
</Card.Root> 