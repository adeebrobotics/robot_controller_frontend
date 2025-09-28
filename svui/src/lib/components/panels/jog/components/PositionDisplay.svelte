<script lang="ts">
  import { COLOR_CLASSES, getAxisConfig } from '$lib/config/jog-config';
  import { Input } from '$lib/components/ui/input';

  interface Props {
    position: number[];
    isEditable?: boolean;
    editablePosition?: number[];
    isMoving?: boolean;
    onPositionChange?: (position: number[]) => void;
  }

  let { position, isEditable = false, editablePosition, isMoving = false, onPositionChange }: Props = $props();

  // Create axis entries with their configuration
  const axisEntries = $derived(getAxisConfig().map((config, index) => ({
    ...config,
    value: isEditable ? (editablePosition?.[index] ?? 0) : (position[index] ?? 0)
  })));

  function handleInputChange(index: number, value: number) {
    if (onPositionChange && editablePosition) {
      const updated = [...editablePosition];
      updated[index] = value;
      onPositionChange(updated);
    }
  }

  // Format values with proper precision
  function formatValue(value: number | undefined, isLinear: boolean): string {
    const safeValue = value ?? 0;
    if (isLinear) {
      return Math.round(safeValue).toString(); // 1mm precision for linear
    } else {
      return safeValue.toFixed(1); // 0.1° precision for angular
    }
  }

  // Get unit display text
  function getUnitText(isLinear: boolean): string {
    return isLinear ? 'mm' : '°';
  }
</script>

<div class="grid gap-2 w-full" style="grid-template-columns: repeat({axisEntries.length}, 1fr);">
  {#each axisEntries as axis, index}
    <div class="text-center">
      <div class="p-2 {COLOR_CLASSES[axis.color].bg} rounded border {COLOR_CLASSES[axis.color].border} w-full">
        <div class="text-xs {COLOR_CLASSES[axis.color].text} font-medium mb-1">
          {axis.key.toUpperCase()} [{getUnitText(axis.isLinear)}]
        </div>
        {#if isEditable}
          <Input
            type="number"
            step={axis.isLinear ? '1' : '0.1'}
            value={axis.value}
            oninput={(e) => handleInputChange(index, parseFloat(e.currentTarget.value) || 0)}
            class="h-8 text-center text-lg font-mono bg-transparent border-0 p-0 focus:ring-1 focus:ring-primary"
            disabled={isMoving}
          />
        {:else}
          <div class="text-xl font-mono">
            {formatValue(axis.value, axis.isLinear)}
          </div>
        {/if}
      </div>
    </div>
  {/each}
</div> 