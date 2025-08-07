<script lang="ts">
  import * as Card from '$lib/components/ui/card';
  import { Button } from '$lib/components/ui/button';
  import { MoveIcon } from '@lucide/svelte';

  interface Props {
    isMoving: boolean;
    onZero: () => void;
    onMoveTo: () => void;
  }

  let { isMoving, onZero, onMoveTo }: Props = $props();

  let moveToOpen = $state(false);

  function onMoveToClick() {
    moveToOpen = !moveToOpen;
    onMoveTo();
  }
</script>

<Card.Root class="w-full">
  <Card.Header class="pb-2">
    <Card.Title class="text-sm">Actions</Card.Title>
  </Card.Header>
  <Card.Content class="pt-0">
    <div class="flex gap-2 justify-center">
      <Button 
        variant="outline" 
        disabled={isMoving}
        onclick={onZero}
        class="flex-1"
      >
        {#if isMoving}
          <div class="animate-spin h-3 w-3 border-2 border-current border-t-transparent rounded-full"></div>
        {:else}
          Zero
        {/if}
      </Button>
      
      <Button 
        variant="outline" 
        disabled={true}
        onclick={onMoveToClick}
        class="flex-1"
      >
        <MoveIcon class="w-4 h-4 mr-1" />
        Move To
      </Button>
    </div>
  </Card.Content>
</Card.Root> 