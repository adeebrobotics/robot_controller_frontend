<script lang="ts">
  import * as Card from '$lib/components/ui/card';
  import { Button } from '$lib/components/ui/button';
  import { MoveIcon, ChevronDown, ChevronUp } from '@lucide/svelte';

  interface Props {
    position: { x: number; y: number; z: number; rz: number };
    isMoving: boolean;
    onMoveTo: (position: { x: number; y: number; z: number; rz: number }) => void;
  }

  let { position, isMoving, onMoveTo }: Props = $props();

  let moveToOpen = $state(false);
  let moveToPosition = $state<{ x: number; y: number; z: number; rz: number }>({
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
            <div class="grid grid-cols-4 gap-2 w-full">
                <!-- X Axis -->
                <div class="flex flex-col items-center gap-1 p-2 bg-blue-50 border border-blue-200 rounded">
                    <span class="text-xs font-medium text-blue-700">X</span>
                    {#if moveToOpen}
                        <input 
                            type="number" 
                            step="0.1" 
                            bind:value={moveToPosition.x}
                            class="text-sm font-mono font-semibold w-full px-1 py-0.5 border rounded text-center"
                            disabled={isMoving}
                        />
                    {:else}
                        <span class="text-sm font-mono font-semibold text-blue-700">{position.x.toFixed(1)}</span>
                    {/if}
                    <span class="text-xs opacity-60">mm</span>
                </div>
                
                <!-- Y Axis -->
                <div class="flex flex-col items-center gap-1 p-2 bg-green-50 border border-green-200 rounded">
                    <span class="text-xs font-medium text-green-700">Y</span>
                    {#if moveToOpen}
                        <input 
                            type="number" 
                            step="0.1" 
                            bind:value={moveToPosition.y}
                            class="text-sm font-mono font-semibold w-full px-1 py-0.5 border rounded text-center"
                            disabled={isMoving}
                        />
                    {:else}
                        <span class="text-sm font-mono font-semibold text-green-700">{position.y.toFixed(1)}</span>
                    {/if}
                    <span class="text-xs opacity-60">mm</span>
                </div>
                
                <!-- Z Axis -->
                <div class="flex flex-col items-center gap-1 p-2 bg-red-50 border border-red-200 rounded">
                    <span class="text-xs font-medium text-red-700">Z</span>
                    {#if moveToOpen}
                        <input 
                            type="number" 
                            step="0.1" 
                            bind:value={moveToPosition.z}
                            class="text-sm font-mono font-semibold w-full px-1 py-0.5 border rounded text-center"
                            disabled={isMoving}
                        />
                    {:else}
                        <span class="text-sm font-mono font-semibold text-red-700">{position.z.toFixed(1)}</span>
                    {/if}
                    <span class="text-xs opacity-60">mm</span>
                </div>
                
                <!-- RZ Axis -->
                <div class="flex flex-col items-center gap-1 p-2 bg-purple-50 border border-purple-200 rounded">
                    <span class="text-xs font-medium text-purple-700">RZ</span>
                    {#if moveToOpen}
                        <input 
                            type="number" 
                            step="0.1" 
                            bind:value={moveToPosition.rz}
                            class="text-sm font-mono font-semibold w-full px-1 py-0.5 border rounded text-center"
                            disabled={isMoving}
                        />
                    {:else}
                        <span class="text-sm font-mono font-semibold text-purple-700">{position.rz.toFixed(1)}</span>
                    {/if}
                    <span class="text-xs opacity-60">°</span>
                </div>
            </div>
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