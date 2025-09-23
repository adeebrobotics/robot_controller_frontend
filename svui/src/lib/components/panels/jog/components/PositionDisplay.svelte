<script lang="ts">
  import type { PositionData } from '../types/jog-panel.types';
  import { COLOR_CLASSES, AXIS_CONFIG } from '../types/mock-data';
  import { Input } from '$lib/components/ui/input';

  interface Props {
    position: PositionData;
    isEditable?: boolean;
    editablePosition?: PositionData;
    isMoving?: boolean;
    onPositionChange?: (position: PositionData) => void;
  }

  let { position, isEditable = false, editablePosition, isMoving = false, onPositionChange }: Props = $props();

  // Create axis entries with their configuration
  const axisEntries = $derived(AXIS_CONFIG.map(config => ({
    ...config,
    value: isEditable ? (editablePosition?.[config.key as keyof PositionData] ?? 0) : position[config.key as keyof PositionData]
  })));

  function handleInputChange(key: string, value: number) {
    if (onPositionChange && editablePosition) {
      const updated = { ...editablePosition, [key]: value };
      onPositionChange(updated);
    }
  }

  // Format values with proper precision
  function formatValue(value: number, unit: string): string {
    if (unit === '°') {
      return value.toFixed(1); // 0.1° precision for angles
    } else {
      return Math.round(value).toString(); // 1mm precision for distances
    }
  }
</script>

<div class="grid grid-cols-4 gap-2 w-full">
  {#each axisEntries as axis}
    <div class="text-center">
      <div class="p-2 {COLOR_CLASSES[axis.color].bg} rounded border {COLOR_CLASSES[axis.color].border} w-full">
        <div class="text-xs {COLOR_CLASSES[axis.color].text} font-medium mb-1">
          {axis.key.toUpperCase()} [{axis.unit}]
        </div>
        {#if isEditable}
          <Input
            type="number"
            step={axis.unit === '°' ? '0.1' : '1'}
            value={axis.value}
            oninput={(e) => handleInputChange(axis.key, parseFloat(e.currentTarget.value) || 0)}
            class="h-8 text-center text-lg font-mono bg-transparent border-0 p-0 focus:ring-1 focus:ring-primary"
            disabled={isMoving}
          />
        {:else}
          <div class="text-xl font-mono">
            {formatValue(axis.value, axis.unit)}
          </div>
        {/if}
      </div>
    </div>
  {/each}
</div> 