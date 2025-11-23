<script lang="ts">
  import { COLOR_CLASSES, getAxisConfig } from '$lib/config/jog-config';
  import { formatPositionValue } from '$lib/utils/position-formatter';
  import { getUnitLabel } from '$lib/config/units-config';

  interface Props {
    position: number[]; // Array of joint positions
  }

  let { position }: Props = $props();

  // Create axis entries with their configuration
  const axisEntries = getAxisConfig().map((config, index) => ({
    ...config,
    value: position[index] ?? 0
  }));

</script>

<div class="flex items-center gap-4">
  {#each axisEntries as axis}
    <div class="flex items-center gap-1">
      <span class="text-xs font-medium {COLOR_CLASSES[axis.color].text}">
        {axis.key.toUpperCase()}:
      </span>
      <span class="text-sm font-mono font-semibold">
        {formatPositionValue(axis.value, axis.isLinear)}
      </span>
      <span class="text-xs opacity-60">
        {getUnitLabel(axis.isLinear)}
      </span>
    </div>
  {/each}
</div> 