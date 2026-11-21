<script lang="ts">
  import * as Card from '$lib/components/ui/card';
  import { Button } from '$lib/components/ui/button';
  import { MoveIcon, ChevronDown, ChevronUp } from '@lucide/svelte';
import { formatPositionValue, roundPositionValue } from '$lib/utils/position-formatter';
import { getInputStep } from '$lib/config/units-config';
import { Input } from '$lib/components/ui/input';

  import { getWorldDofsForType, type WorldType } from '$lib/painters/axes';
  import type { WorldAxisName } from '../types/jog-panel.types';

  interface Props {
    position: Partial<Record<WorldAxisName, number>>;
    worldType?: WorldType;
    isMoving: boolean;
    onMoveTo: (position: Record<string, number>) => void;
  }

  let { position, worldType = 'XYZ', isMoving, onMoveTo }: Props = $props();

  const activeDofs = $derived(getWorldDofsForType(worldType));

  const gridColsClass = $derived(
    worldType === 'XYZ' ? 'grid-cols-3' : worldType === 'XYZRz' ? 'grid-cols-4' : 'grid-cols-3 sm:grid-cols-6'
  );

  const AXIS_STYLES: Record<string, { bg: string; text: string }> = {
    x: {
      bg: 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800',
      text: 'text-blue-700 dark:text-blue-400'
    },
    y: {
      bg: 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800',
      text: 'text-green-700 dark:text-green-400'
    },
    z: {
      bg: 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800',
      text: 'text-red-700 dark:text-red-400'
    },
    rx: {
      bg: 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800',
      text: 'text-rose-700 dark:text-rose-400'
    },
    ry: {
      bg: 'bg-teal-50 dark:bg-teal-950/30 border-teal-200 dark:border-teal-800',
      text: 'text-teal-700 dark:text-teal-400'
    },
    rz: {
      bg: 'bg-purple-50 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800',
      text: 'text-purple-700 dark:text-purple-400'
    }
  };

  let moveToOpen = $state(false);
  let moveToPosition = $state<Record<string, number>>({});
  let moveToInput = $state<Record<string, string>>({});

  function toggleMoveToPanel() {
    moveToOpen = !moveToOpen;
    if (moveToOpen) {
      resetMoveToForm();
    }
  }

  function handleMoveToSubmit() {
    const roundedPosition: Record<string, number> = {};
    for (const dof of activeDofs) {
      const parsed = parseFloat(moveToInput[dof.key] ?? '0');
      const val = Number.isFinite(parsed) ? parsed : (moveToPosition[dof.key] ?? position[dof.key] ?? 0);
      roundedPosition[dof.key] = roundPositionValue(val, dof.kind === 'linear');
    }
    onMoveTo(roundedPosition);
    moveToOpen = false;
  }

  function resetMoveToForm() {
    const newPos: Record<string, number> = {};
    const newInput: Record<string, string> = {};
    for (const dof of activeDofs) {
      const val = position[dof.key] ?? 0;
      newPos[dof.key] = val;
      newInput[dof.key] = formatPositionValue(val, dof.kind === 'linear');
    }
    moveToPosition = newPos;
    moveToInput = newInput;
  }
</script>

<Card.Root class="w-full gap-2 py-4">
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
            <div class="grid {gridColsClass} gap-2 w-full">
                {#each activeDofs as dof}
                    {@const style = AXIS_STYLES[dof.key] ?? AXIS_STYLES.x}
                    <div class="flex flex-col items-center gap-1 p-2 {style.bg} border rounded">
                        <span class="text-xs font-medium {style.text}">{dof.label}</span>
                        {#if moveToOpen}
                            <Input
                              type="number"
                              step={getInputStep(dof.kind === 'linear')}
                              bind:value={moveToInput[dof.key]}
                              onchange={() => {
                                const parsed = parseFloat(moveToInput[dof.key]);
                                if (Number.isFinite(parsed)) moveToPosition[dof.key] = parsed;
                                moveToInput[dof.key] = formatPositionValue(moveToPosition[dof.key] ?? 0, dof.kind === 'linear');
                              }}
                              class="text-sm font-mono font-semibold w-full px-1 py-0.5 border rounded text-center"
                              disabled={isMoving}
                            />
                        {:else}
                            <span class="text-sm font-mono font-semibold {style.text}">
                              {formatPositionValue(position[dof.key] ?? 0, dof.kind === 'linear')}
                            </span>
                        {/if}
                        <span class="text-xs opacity-60">{dof.unit}</span>
                    </div>
                {/each}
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