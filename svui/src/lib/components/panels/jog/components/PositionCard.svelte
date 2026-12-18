<script lang="ts">
  import * as Card from '$lib/components/ui/card';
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
  const gridColsClass = $derived(worldType === 'XYZ' ? 'grid-cols-3' : worldType === 'XYZRz' ? 'grid-cols-4' : 'grid-cols-3 sm:grid-cols-6');
  const styles: Record<string, { bg: string; text: string }> = {
    x: { bg: 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800', text: 'text-blue-700 dark:text-blue-400' },
    y: { bg: 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800', text: 'text-green-700 dark:text-green-400' },
    z: { bg: 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800', text: 'text-red-700 dark:text-red-400' },
    rx: { bg: 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800', text: 'text-rose-700 dark:text-rose-400' },
    ry: { bg: 'bg-teal-50 dark:bg-teal-950/30 border-teal-200 dark:border-teal-800', text: 'text-teal-700 dark:text-teal-400' },
    rz: { bg: 'bg-purple-50 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800', text: 'text-purple-700 dark:text-purple-400' }
  };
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

<Card.Root class="w-full gap-2 py-4">
  <Card.Header class="pb-2">
    <Card.Title class="flex items-center gap-2">
      World Position
      {#if isMoving}<div class="animate-spin h-3 w-3 border-2 border-primary border-t-transparent rounded-full"></div>{/if}
    </Card.Title>
  </Card.Header>
  <Card.Content class="pt-0 pb-0">
    <form onsubmit={(event) => { event.preventDefault(); submit(); }}>
      <div class="grid {gridColsClass} gap-2 w-full">
        {#each activeDofs as dof}
          {@const style = styles[dof.key] ?? styles.x}
          <label class="flex flex-col items-center gap-1 p-2 {style.bg} border rounded">
            <span class="text-xs font-medium {style.text}">{dof.label}</span>
            <Input type="number" step={getInputStep(dof.kind === 'linear')} bind:value={draft[dof.key]}
              onfocus={() => editing = true}
              onkeydown={(event) => { if (event.key === 'Enter') { event.preventDefault(); submit(); } }}
              class="text-sm font-mono font-semibold w-full px-1 py-0.5 border rounded text-center"
              disabled={isMoving} aria-label={`${dof.label} world position (${dof.unit})`} />
            <span class="text-xs opacity-60">{dof.unit}</span>
          </label>
        {/each}
      </div>
    </form>
  </Card.Content>
</Card.Root>
