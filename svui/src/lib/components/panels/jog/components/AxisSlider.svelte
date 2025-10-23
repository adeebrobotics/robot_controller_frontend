<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { Input } from '$lib/components/ui/input';
  import { Toggle } from "$lib/components/ui/toggle/index.js";
  import { Power } from '@lucide/svelte';
  import type { AxisSliderProps } from '../types/jog-panel.types';
  import { COLOR_CLASSES } from '$lib/config/jog-config';
  import { jogService } from '$lib/services/jog.service';
  import { logger } from '$lib/utils/logger';
  
  let { axisKey, label, color, isLinear, stepSize, currentValue, settings, disabled, servoEnabled, onMove, onServoToggle }: AxisSliderProps = $props();

  // Get unit display text
  const unit = isLinear ? 'mm' : '°';

  // Format display value with proper precision
  function formatValue(value: number): string {
    if (value === undefined) {
      logger.warn('Value is undefined');
      return '0';
    }
    if (isLinear) {
      return Math.round(value).toString(); // 1mm precision for linear
    } else {
      return value.toFixed(1); // 0.1° precision for angular
    }
  }

  let inputValue = $state(formatValue(currentValue));

  function moveNegative() {
    if (disabled || !settings || !servoEnabled) return;
    const newValue = currentValue - stepSize;
    if (newValue >= settings.min) {
      onMove(axisKey, -1); // Pass normalized direction value
    }
  }

  function movePositive() {
    if (disabled || !settings || !servoEnabled) return;
    const newValue = currentValue + stepSize;
    if (newValue <= settings.max) {
      onMove(axisKey, 1); // Pass normalized direction value
    }
  }

  function handleInputChange() {
    if (!settings || !servoEnabled) return;
    const value = parseFloat(inputValue);
    if (!isNaN(value) && value >= settings.min && value <= settings.max) {
      const movement = value - currentValue;
      // Convert absolute movement to normalized value for jog service
      const normalizedMovement = movement / stepSize;
      onMove(axisKey, normalizedMovement);
    } else {
      // Reset to current value if invalid
      inputValue = formatValue(currentValue);
    }
  }

  function zeroAxis() {
    if (disabled || !servoEnabled) return;
    jogService.zeroAxis(axisKey);
  }

  // Update input value when currentValue changes (from position updates)
  $effect(() => {
    inputValue = formatValue(currentValue);
  });
</script>

<div class="border rounded-lg p-3 {COLOR_CLASSES[color].border} {COLOR_CLASSES[color].bg} {disabled ? 'opacity-50' : ''}">
  <div class="flex items-center justify-between mb-2">
    <h4 class="font-medium text-sm {COLOR_CLASSES[color].text}">{label}</h4>
    <div class="text-xs opacity-75">
    </div>
  </div>

  <div class="flex items-center gap-3">
    <!-- Negative Movement Button -->
    <Button
      variant="outline"
      size="sm"
      disabled={disabled || !servoEnabled}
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
        disabled={disabled || !servoEnabled}
        class="text-center font-mono text-sm h-8"
        placeholder="0"
      />
      <span class="text-xs w-8">{unit}</span>
    </div>

    <!-- Positive Movement Button -->
    <Button
      variant="outline"
      size="sm"
      disabled={disabled || !servoEnabled}
      onclick={movePositive}
      class="w-12 h-8 p-0 {COLOR_CLASSES[color].button}"
    >
      +
    </Button>

    <!-- Servo Control -->
    <div class="flex items-center gap-2">
      <span class="text-xs font-medium text-muted-foreground">SERVO</span>
      <Toggle 
        pressed={servoEnabled}
        onPressedChange={onServoToggle}
        size="sm"
        variant="servo"
        class="min-w-[60px]"
        {disabled}
        aria-label={`Toggle servo for ${label}`}
      >
        <Power class="size-3 mr-1" />
        {servoEnabled ? 'ON' : 'OFF'}
      </Toggle>
    </div>

    <!-- Zero Button -->
    <Button
      variant="ghost"
      size="sm"
      disabled={disabled || !servoEnabled}
      onclick={zeroAxis}
      class="w-16 h-8 p-0 text-xs"
    >
      Zero
    </Button>
  </div>

  <!-- Step Size Indicator -->
  <div class="mt-2 text-xs opacity-75 text-center">
    Step: ±{stepSize} {unit}
  </div>
</div> 