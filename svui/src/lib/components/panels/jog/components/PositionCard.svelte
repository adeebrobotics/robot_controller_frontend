<script lang="ts">
  import * as Card from '$lib/components/ui/card';
  import { Button } from '$lib/components/ui/button';
  import { MoveIcon, ChevronDown, ChevronUp } from '@lucide/svelte';
import { formatPositionValue, roundPositionValue } from '$lib/utils/position-formatter';
import { getInputStep } from '$lib/config/units-config';
import { Input } from '$lib/components/ui/input';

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

// String-backed inputs formatted for display precision
let moveToInput = $state<{ x: string; y: string; z: string; rz: string }>({
  x: '0',
  y: '0',
  z: '0',
  rz: '0'
});

  function toggleMoveToPanel() {
    moveToOpen = !moveToOpen;
    // Set default values to current position when opening Move To mode
    if (moveToOpen) {
      moveToPosition = { ...position };
      // initialize formatted string inputs using the configured display decimals
      moveToInput = {
        x: formatPositionValue(moveToPosition.x, true),
        y: formatPositionValue(moveToPosition.y, true),
        z: formatPositionValue(moveToPosition.z, true),
        rz: formatPositionValue(moveToPosition.rz, false)
      };
    }
  }

  function handleMoveToSubmit() {
    // parse strings into numbers and round values to appropriate precision
    const parsedX = parseFloat(moveToInput.x);
    const parsedY = parseFloat(moveToInput.y);
    const parsedZ = parseFloat(moveToInput.z);
    const parsedRz = parseFloat(moveToInput.rz);

    const parsed = {
      x: Number.isFinite(parsedX) ? parsedX : moveToPosition.x,
      y: Number.isFinite(parsedY) ? parsedY : moveToPosition.y,
      z: Number.isFinite(parsedZ) ? parsedZ : moveToPosition.z,
      rz: Number.isFinite(parsedRz) ? parsedRz : moveToPosition.rz
    };

    const roundedPosition = {
      x: roundPositionValue(parsed.x, true),   // Linear
      y: roundPositionValue(parsed.y, true),   // Linear
      z: roundPositionValue(parsed.z, true),   // Linear
      rz: roundPositionValue(parsed.rz, false) // Angular
    };
    onMoveTo(roundedPosition);
    moveToOpen = false; // Close panel after submission
  }

  // Sync moveToInput with moveToPosition when moved externally while open
  $effect(() => {
    if (moveToOpen) {
      moveToInput = {
        x: formatPositionValue(moveToPosition.x, true),
        y: formatPositionValue(moveToPosition.y, true),
        z: formatPositionValue(moveToPosition.z, true),
        rz: formatPositionValue(moveToPosition.rz, false)
      };
    }
  });

  function resetMoveToForm() {
    moveToPosition = { ...position };
    moveToInput = {
      x: formatPositionValue(moveToPosition.x, true),
      y: formatPositionValue(moveToPosition.y, true),
      z: formatPositionValue(moveToPosition.z, true),
      rz: formatPositionValue(moveToPosition.rz, false)
    };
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
                <div class="flex flex-col items-center gap-1 p-2 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded">
                    <span class="text-xs font-medium text-blue-700 dark:text-blue-400">X</span>
                    {#if moveToOpen}
                        <Input
                          type="number"
                          step={getInputStep(true)}
                          bind:value={moveToInput.x}
                          onchange={() => { const parsed = parseFloat(moveToInput.x); if (Number.isFinite(parsed)) moveToPosition.x = parsed; moveToInput.x = formatPositionValue(moveToPosition.x, true); }}
                          class="text-sm font-mono font-semibold w-full px-1 py-0.5 border rounded text-center"
                          disabled={isMoving}
                        />
                    {:else}
                        <span class="text-sm font-mono font-semibold text-blue-700 dark:text-blue-400">{formatPositionValue(position.x, true)}</span>
                    {/if}
                    <span class="text-xs opacity-60">mm</span>
                </div>
                
                <!-- Y Axis -->
                <div class="flex flex-col items-center gap-1 p-2 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded">
                    <span class="text-xs font-medium text-green-700 dark:text-green-400">Y</span>
                    {#if moveToOpen}
                        <Input
                          type="number"
                          step={getInputStep(true)}
                          bind:value={moveToInput.y}
                          onchange={() => { const parsed = parseFloat(moveToInput.y); if (Number.isFinite(parsed)) moveToPosition.y = parsed; moveToInput.y = formatPositionValue(moveToPosition.y, true); }}
                          class="text-sm font-mono font-semibold w-full px-1 py-0.5 border rounded text-center"
                          disabled={isMoving}
                        />
                    {:else}
                        <span class="text-sm font-mono font-semibold text-green-700 dark:text-green-400">{formatPositionValue(position.y, true)}</span>
                    {/if}
                    <span class="text-xs opacity-60">mm</span>
                </div>
                
                <!-- Z Axis -->
                <div class="flex flex-col items-center gap-1 p-2 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded">
                    <span class="text-xs font-medium text-red-700 dark:text-red-400">Z</span>
                    {#if moveToOpen}
                        <Input
                          type="number"
                          step={getInputStep(true)}
                          bind:value={moveToInput.z}
                          onchange={() => { const parsed = parseFloat(moveToInput.z); if (Number.isFinite(parsed)) moveToPosition.z = parsed; moveToInput.z = formatPositionValue(moveToPosition.z, true); }}
                          class="text-sm font-mono font-semibold w-full px-1 py-0.5 border rounded text-center"
                          disabled={isMoving}
                        />
                    {:else}
                        <span class="text-sm font-mono font-semibold text-red-700 dark:text-red-400">{formatPositionValue(position.z, true)}</span>
                    {/if}
                    <span class="text-xs opacity-60">mm</span>
                </div>
                
                <!-- RZ Axis -->
                <div class="flex flex-col items-center gap-1 p-2 bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 rounded">
                    <span class="text-xs font-medium text-purple-700 dark:text-purple-400">RZ</span>
                    {#if moveToOpen}
                        <Input
                          type="number"
                          step={getInputStep(false)}
                          bind:value={moveToInput.rz}
                          onchange={() => { const parsed = parseFloat(moveToInput.rz); if (Number.isFinite(parsed)) moveToPosition.rz = parsed; moveToInput.rz = formatPositionValue(moveToPosition.rz, false); }}
                          class="text-sm font-mono font-semibold w-full px-1 py-0.5 border rounded text-center"
                          disabled={isMoving}
                        />
                    {:else}
                        <span class="text-sm font-mono font-semibold text-purple-700 dark:text-purple-400">{formatPositionValue(position.rz, false)}</span>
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