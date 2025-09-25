<script lang="ts">
  import type { PositionData } from '../types/jog-panel.types';
  import { COLOR_CLASSES, getAxisConfig } from '../types/mock-data';

  interface Props {
    position: PositionData;
  }

  let { position }: Props = $props();

  // Create axis entries with their configuration
  const axisEntries = getAxisConfig().map(config => ({
    ...config,
    value: position[config.key as keyof PositionData] ?? 0
  }));
</script>

<div class="flex items-center gap-4">
  {#each axisEntries as axis}
    <div class="flex items-center gap-1">
      <span class="text-xs font-medium {COLOR_CLASSES[axis.color].text}">
        {axis.key.toUpperCase()}:
      </span>
      <span class="text-sm font-mono font-semibold">
        {axis.isLinear ? Math.round(axis.value).toString() : axis.value.toFixed(1)}
      </span>
      <span class="text-xs opacity-60">
        {axis.isLinear ? 'mm' : '°'}
      </span>
    </div>
  {/each}
</div> 