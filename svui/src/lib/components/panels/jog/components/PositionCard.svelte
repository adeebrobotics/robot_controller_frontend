<script lang="ts">
  import * as Card from '$lib/components/ui/card';
  import { Button } from '$lib/components/ui/button';
  import { MoveIcon, ChevronDown, ChevronUp } from '@lucide/svelte';
  import PositionDisplay from './PositionDisplay.svelte';
  import type { PositionData } from '../types/jog-panel.types';

  interface Props {
    position: { x: number; y: number; z: number; rz: number };
    isMoving: boolean;
    onMoveTo: (position: PositionData) => void;
  }

  let { position, isMoving, onMoveTo }: Props = $props();

  let moveToOpen = $state(false);
  let moveToPosition = $state<PositionData>({
    x: 0,
    y: 0,
    z: 0,
    rz: 0
  });

  function toggleMoveToPanel() {
    moveToOpen = !moveToOpen;
    // Set default values to current position when opening Move To mode
    if (moveToOpen) {
      moveToPosition = { ...position };
    }
  }

  function handleMoveToSubmit() {
    onMoveTo(moveToPosition);
    moveToOpen = false; // Close panel after submission
  }

  function resetMoveToForm() {
    moveToPosition = { ...position };
  }
</script>

<Card.Root class="w-full gap-2 py-4 ">
    <Card.Header class="pb-2">
        <Card.Title class="flex items-center justify-between">
            <div class="flex items-center gap-2">
                World Position
                {#if isMoving}
                    <div class="animate-spin h-3 w-3 border-2 border-primary border-t-transparent rounded-full"></div>
                {/if}
            </div>
            <!-- Move To Button -->
            <Button 
                variant="outline"
                size="sm"
                disabled={isMoving}
                onclick={toggleMoveToPanel}
            >
                {#if moveToOpen}
                    <MoveIcon class="w-3 h-3 mr-1" />
                    Move To
                    <ChevronUp class="w-3 h-3 ml-1" />
                {:else}
                    <MoveIcon class="w-3 h-3 mr-1" />
                    Move To
                    <ChevronDown class="w-3 h-3 ml-1" />
                {/if}
            </Button>
        </Card.Title>
    </Card.Header>
    <Card.Content class="pt-0 pb-0 space-y-3">
        <!-- Edit Prompt when in Move To mode -->
        {#if moveToOpen}
            <div class="text-center text-sm text-muted-foreground bg-muted/50 rounded px-2 py-1">
                Edit the values below and click Move
            </div>
        {/if}

        <!-- Position Display (editable when moveToOpen) -->
        <div class="w-full">
            <PositionDisplay 
                {position} 
                isEditable={moveToOpen}
                editablePosition={moveToPosition}
                {isMoving}
                onPositionChange={(newPos) => moveToPosition = newPos}
            />
        </div>

        <!-- Action Buttons when in edit mode -->
        {#if moveToOpen}
            <div class="flex gap-2 pt-2">
                <Button
                    variant="outline"
                    size="sm"
                    onclick={resetMoveToForm}
                    disabled={isMoving}
                    class="flex-1"
                >
                    Reset
                </Button>
                <Button
                    size="sm"
                    onclick={handleMoveToSubmit}
                    disabled={isMoving}
                    class="flex-1"
                >
                    {#if isMoving}
                        <div class="animate-spin h-3 w-3 border-2 border-current border-t-transparent rounded-full mr-1"></div>
                    {/if}
                    Move
                </Button>
            </div>
        {/if}
    </Card.Content>
</Card.Root> 