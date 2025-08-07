<script lang="ts">
  import * as Card from '$lib/components/ui/card';
  import PositionDisplay from './PositionDisplay.svelte';

  interface Props {
    position: { x: number; y: number; z: number; rz: number };
    isMoving: boolean;
  }

  let { position, isMoving }: Props = $props();
</script>

<Card.Root class="w-full gap-2 py-4 ">
    <Card.Header class="pb-2">
        <Card.Title class="flex items-center gap-2">
            World Position
            {#if isMoving}
                <div class="animate-spin h-3 w-3 border-2 border-primary border-t-transparent rounded-full"></div>
            {/if} 
        </Card.Title>
    </Card.Header>
    <Card.Content class="pt-0 pb-0">
        <div class="w-full">
            <PositionDisplay {position} />
        </div>
    </Card.Content>
</Card.Root> 