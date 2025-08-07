<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { Input } from '$lib/components/ui/input';
  import type { AxisSliderProps } from '../types/jog-panel.types';
  import { COLOR_CLASSES } from '../types/mock-data';

  let { axisKey, label, color, unit, stepSize, settings, disabled, onMove }: AxisSliderProps = $props();

  let currentValue = $state(0);
  let inputValue = $state('0');

  function moveNegative() {
    if (disabled) return;
    const newValue = currentValue - stepSize;
    if (newValue >= settings.min) {
      currentValue = newValue;
      inputValue = newValue.toString();
      onMove(axisKey, -stepSize);
    }
  }

  function movePositive() {
    if (disabled) return;
    const newValue = currentValue + stepSize;
    if (newValue <= settings.max) {
      currentValue = newValue;
      inputValue = newValue.toString();
      onMove(axisKey, stepSize);
    }
  }

  function handleInputChange() {
    const value = parseFloat(inputValue);
    if (!isNaN(value) && value >= settings.min && value <= settings.max) {
      const movement = value - currentValue;
      currentValue = value;
      onMove(axisKey, movement);
    } else {
      // Reset to current value if invalid
      inputValue = currentValue.toString();
    }
  }

  function resetAxis() {
    const movement = -currentValue;
    currentValue = 0;
    inputValue = '0';
    onMove(axisKey, movement);
  }
</script>

<div class="border rounded-lg p-3 {COLOR_CLASSES[color].border} {COLOR_CLASSES[color].bg} {disabled ? 'opacity-50' : ''}">
  <div class="flex items-center justify-between mb-2">
    <h4 class="font-medium text-sm {COLOR_CLASSES[color].text}">{label}</h4>
    <div class="text-xs opacity-75">
      Range: {settings.min} to {settings.max} {unit}
    </div>
  </div>

  <div class="flex items-center gap-3">
    <!-- Negative Movement Button -->
    <Button
      variant="outline"
      size="sm"
      {disabled}
      onclick={moveNegative}
      class="w-12 h-8 p-0 {COLOR_CLASSES[color].button}"
    >
      -
    </Button>

    <!-- Current Value Input -->
    <div class="flex-1 flex items-center gap-2">
      <Input
        bind:value={inputValue}
        onchange={handleInputChange}
        {disabled}
        class="text-center font-mono text-sm h-8"
        placeholder="0"
      />
      <span class="text-xs w-8">{unit}</span>
    </div>

    <!-- Positive Movement Button -->
    <Button
      variant="outline"
      size="sm"
      {disabled}
      onclick={movePositive}
      class="w-12 h-8 p-0 {COLOR_CLASSES[color].button}"
    >
      +
    </Button>

    <!-- Reset Button -->
    <Button
      variant="ghost"
      size="sm"
      {disabled}
      onclick={resetAxis}
      class="w-16 h-8 p-0 text-xs"
    >
      Reset
    </Button>
  </div>

  <!-- Step Size Indicator -->
  <div class="mt-2 text-xs opacity-75 text-center">
    Step: ±{stepSize} {unit}
  </div>
</div> 