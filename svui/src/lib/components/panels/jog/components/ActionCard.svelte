<script lang="ts">
  import * as Card from '$lib/components/ui/card';
  import { Button } from '$lib/components/ui/button';
  import { Input } from '$lib/components/ui/input';
  import { Label } from '$lib/components/ui/label';
  import { MoveIcon, ChevronDown, ChevronUp } from '@lucide/svelte';
  import type { PositionData } from '../types/jog-panel.types';

  interface Props {
    isMoving: boolean;
    onZero: () => void;
    onMoveTo: (position: PositionData) => void;
  }

  let { isMoving, onZero, onMoveTo }: Props = $props();

  let moveToOpen = $state(false);
  let moveToPosition = $state<PositionData>({
    x: 0,
    y: 0,
    z: 0,
    rz: 0
  });

  function toggleMoveToPanel() {
    moveToOpen = !moveToOpen;
  }

  function handleMoveToSubmit() {
    onMoveTo(moveToPosition);
    moveToOpen = false; // Close panel after submission
  }

  function resetMoveToForm() {
    moveToPosition = { x: 0, y: 0, z: 0, rz: 0 };
  }
</script>

<Card.Root class="w-full">
  <Card.Header class="pb-2">
    <Card.Title class="text-sm">Actions</Card.Title>
  </Card.Header>
  <Card.Content class="pt-0 space-y-3">
    <!-- Action Buttons Row -->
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
        disabled={isMoving}
        onclick={toggleMoveToPanel}
        class="flex-1"
      >
        {#if moveToOpen}
          <MoveIcon class="w-4 h-4 mr-1" />
          Move To
          <ChevronUp class="w-3 h-3 ml-1" />
        {:else}
          <ChevronDown class="w-4 h-4 mr-1" />
          Move To
        {/if}
      </Button>
    </div>

    <!-- Collapsible Move To Form -->
    {#if moveToOpen}
      <div class="border-t pt-3 space-y-3 animate-in slide-in-from-top-2 duration-200">
        <!-- Position Inputs in Single Line -->
        <div class="flex items-end justify-center gap-4">
          <!-- X Position -->
          <div class="flex flex-col items-center gap-1">
            <Label for="move-x" class="text-sm font-medium text-red-600">X</Label>
            <Input
              id="move-x"
              type="number"
              step="0.1"
              bind:value={moveToPosition.x}
              placeholder="0.0"
              class="h-8 w-16 text-sm text-center"
              disabled={isMoving}
            />
            <span class="text-xs opacity-60">mm</span>
          </div>

          <!-- Y Position -->
          <div class="flex flex-col items-center gap-1">
            <Label for="move-y" class="text-sm font-medium text-green-600">Y</Label>
            <Input
              id="move-y"
              type="number"
              step="0.1"
              bind:value={moveToPosition.y}
              placeholder="0.0"
              class="h-8 w-16 text-sm text-center"
              disabled={isMoving}
            />
            <span class="text-xs opacity-60">mm</span>
          </div>

          <!-- Z Position -->
          <div class="flex flex-col items-center gap-1">
            <Label for="move-z" class="text-sm font-medium text-blue-600">Z</Label>
            <Input
              id="move-z"
              type="number"
              step="0.1"
              bind:value={moveToPosition.z}
              placeholder="0.0"
              class="h-8 w-16 text-sm text-center"
              disabled={isMoving}
            />
            <span class="text-xs opacity-60">mm</span>
          </div>

          <!-- RZ Position -->
          <div class="flex flex-col items-center gap-1">
            <Label for="move-rz" class="text-sm font-medium text-purple-600">RZ</Label>
            <Input
              id="move-rz"
              type="number"
              step="0.1"
              bind:value={moveToPosition.rz}
              placeholder="0.0"
              class="h-8 w-16 text-sm text-center"
              disabled={isMoving}
            />
            <span class="text-xs opacity-60">°</span>
          </div>
        </div>

        <!-- Form Action Buttons -->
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
      </div>
    {/if}
  </Card.Content>
</Card.Root> 