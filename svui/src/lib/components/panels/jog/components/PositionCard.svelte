<script lang="ts">
  import * as Card from '$lib/components/ui/card';
  import { formatPositionValue, roundPositionValue } from '$lib/utils/position-formatter';
  import { getInputStep } from '$lib/config/units-config';
  import { Input } from '$lib/components/ui/input';
  import { getWorldDofsForType, type WorldType } from '$lib/painters/axes';
  import { uiConfig } from '$lib/stores/system/ui-config.svelte';
  import type { WorldAxisName } from '../types/jog-panel.types';

  interface Props {
    position: Partial<Record<WorldAxisName, number>>;
    worldType?: WorldType;
    isMoving: boolean;
    onMoveTo: (position: Record<string, number>) => void;
  }
  let { position, worldType = 'XYZ', isMoving, onMoveTo }: Props = $props();
  const activeDofs = $derived(getWorldDofsForType(worldType));
  // Use a compact three-column layout in narrow jog dialogs; expand only on wide screens.
  const gridColsClass = $derived(worldType === 'XYZ' ? 'grid-cols-3' : worldType === 'XYZRz' ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3 2xl:grid-cols-6');
  let draft = $state<Record<string, string>>({});
  let editing = $state(false);
  $effect(() => {
    if (editing) return;
    const next: Record<string, string> = {};
    for (const dof of activeDofs) next[dof.key] = formatPositionValue(position[dof.key] ?? 0, dof.kind === 'linear');
    draft = next;
  });
  function submit() {
    const target: Record<string, number> = {};
    for (const dof of activeDofs) {
      const value = Number.parseFloat(draft[dof.key] ?? '');
      if (!Number.isFinite(value)) return;
      target[dof.key] = roundPositionValue(value, dof.kind === 'linear');
    }
    editing = false;
    onMoveTo(target);
  }
</script>

<Card.Root class="w-full gap-0 py-0 border-0 shadow-none rounded-none bg-transparent">
  <Card.Header class="pb-1 px-0">
    <Card.Title class="flex items-center gap-2">
      World Position
      {#if isMoving}<div class="animate-spin h-3 w-3 border-2 border-primary border-t-transparent rounded-full"></div>{/if}
    </Card.Title>
  </Card.Header>
  <Card.Content class="pt-0 pb-0 px-0">
    <form onsubmit={(event) => { event.preventDefault(); submit(); }}>
      <div class="grid {gridColsClass} gap-2 w-full">
        {#each activeDofs as dof}
          {@const axisColor = uiConfig.jog.drawing.colors[dof.key]}
          <label class="flex flex-col items-center gap-1 p-2 border rounded"
            style={`color: ${axisColor}; border-color: ${axisColor}; background-color: color-mix(in srgb, ${axisColor} 10%, transparent)`}>
            <span class="text-xs font-medium">{dof.label}</span>
            <Input type="number" step={getInputStep(dof.kind === 'linear')} bind:value={draft[dof.key]}
              onfocus={() => editing = true}
              onkeydown={(event) => { if (event.key === 'Enter') { event.preventDefault(); submit(); } }}
              class="text-sm font-mono font-semibold w-full px-1 py-0.5 border-0 shadow-none rounded-none text-center"
              disabled={isMoving} aria-label={`${dof.label} world position (${dof.unit})`} />
            <span class="text-xs opacity-60">{dof.unit}</span>
          </label>
        {/each}
      </div>
    </form>
  </Card.Content>
</Card.Root>
