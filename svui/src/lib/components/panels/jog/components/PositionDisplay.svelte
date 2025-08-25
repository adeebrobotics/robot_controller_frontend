<script lang="ts">
  import type { PositionData } from '../types/jog-panel.types';
  import { COLOR_CLASSES, AXIS_CONFIG } from '../types/mock-data';

  interface Props {
    position: PositionData;
  }

  let { position }: Props = $props();

  // Create axis entries with their configuration
  const axisEntries = $derived(AXIS_CONFIG.map(config => ({
    ...config,
    value: position[config.key as keyof PositionData]
  })));
</script>

<div class="grid grid-cols-4 gap-2 w-full">
  {#each axisEntries as axis}
    <div class="text-center">
      <div class="text-xs font-medium {COLOR_CLASSES[axis.color].text} mb-1">
        {axis.key.toUpperCase()} [{axis.unit}]
      </div>
      <div class="text-xl font-mono bg-gradient-to-br {COLOR_CLASSES[axis.color].bg} px-3 py-2 rounded border {COLOR_CLASSES[axis.color].border} w-full">
        {axis.value.toPrecision(3)}
      </div>
    </div>
  {/each}
</div> 