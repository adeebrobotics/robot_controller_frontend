<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { Input } from '$lib/components/ui/input';
  import { Loader2, Power } from '@lucide/svelte';
  import type { AxisSliderProps } from '../types/jog-panel.types';
  import { COLOR_CLASSES } from '$lib/config/jog-config';
  import { jogService } from '$lib/services/jog.service';
  import { logger } from '$lib/utils/logger';
  import { formatPositionValue } from '$lib/utils/position-formatter';
  import { getUnitLabel } from '$lib/config/units-config';
  import { motionService } from '$lib/services/motion.service';
  import { parseAxisIndex } from '$lib/services/jog.service';
  import { onMount } from 'svelte';
  
  let { axisKey, label, color, isLinear, stepSize, currentValue, settings, disabled, movementDisabled, servoEnabled, onMove, onServoToggle }: AxisSliderProps = $props();

  // Get unit display text
  const unit = $derived(getUnitLabel(isLinear));

  let inputValue = $state('');
  let servoTogglePending = $state(false);
  let speedPercent = $state(100);
  let speedDraft = $state('100');
  let speedSaving = $state(false);
  let speedInputFocused = $state(false);

  function getCachedSpeed(index: number): number | undefined {
    const value = window.localStorage.getItem(`jog-axis-speed-${index}`);
    if (value === null) return undefined;
    const percent = Number(value);
    return Number.isInteger(percent) && percent >= 1 && percent <= 255 ? percent : undefined;
  }

  function cacheSpeed(index: number, percent: number): void {
    window.localStorage.setItem(`jog-axis-speed-${index}`, String(percent));
  }

  async function refreshSpeed(index: number): Promise<void> {
    const result = await motionService.axisGetSpeedPercent(index);
    if (result.success && result.data !== undefined) {
      speedPercent = result.data;
      cacheSpeed(index, result.data);
      if (!speedInputFocused) speedDraft = String(result.data);
    }
  }

  onMount(() => {
    const index = parseAxisIndex(axisKey);
    if (index < 0) return;
    const cachedSpeed = getCachedSpeed(index);
    if (cachedSpeed !== undefined) {
      speedPercent = cachedSpeed;
      speedDraft = String(cachedSpeed);
    }
    void refreshSpeed(index);
    const interval = window.setInterval(() => void refreshSpeed(index), 5000);
    return () => window.clearInterval(interval);
  });

  async function saveSpeedPercent() {
    const index = parseAxisIndex(axisKey);
    const percent = Number(speedDraft);
    if (index < 0 || !Number.isInteger(percent) || percent < 1 || percent > 255) return;
    speedSaving = true;
    try {
      const result = await motionService.axisSetSpeedPercent(index, percent);
      if (result.success) {
        speedPercent = percent;
        cacheSpeed(index, percent);
      }
    } finally {
      speedSaving = false;
    }
  }

  async function toggleServo() {
    if (disabled || servoTogglePending) return;

    servoTogglePending = true;
    try {
      await onServoToggle(!servoEnabled);
    } finally {
      servoTogglePending = false;
    }
  }

  function moveNegative() {
    if (movementDisabled || !settings || !servoEnabled) return;
    const newValue = currentValue - stepSize;
    if (newValue >= settings.min) {
      onMove(axisKey, -1); // Pass normalized direction value
    }
  }

  function movePositive() {
    if (movementDisabled || !settings || !servoEnabled) return;
    const newValue = currentValue + stepSize;
    if (newValue <= settings.max) {
      onMove(axisKey, 1); // Pass normalized direction value
    }
  }

  function handleInputChange() {
    if (movementDisabled || !settings || !servoEnabled) return;
    const value = parseFloat(inputValue);
    if (!isNaN(value) && value >= settings.min && value <= settings.max) {
      const movement = value - currentValue;
      // Convert absolute movement to normalized value for jog service
      const normalizedMovement = movement / stepSize;
      onMove(axisKey, normalizedMovement);
    } else {
      // Reset to current value if invalid
      inputValue = formatPositionValue(currentValue, isLinear);
    }
  }

  function zeroAxis() {
    if (disabled || !servoEnabled) return;
    const confirmed = window.confirm(
      `Zeroing ${label} will overwrite its zero offset in the config file and update the config file. Continue?`
    );
    if (!confirmed) return;

    jogService.zeroAxis(axisKey);
  }

  // Update input value when currentValue changes (from position updates)
  $effect(() => {
    inputValue = formatPositionValue(currentValue, isLinear);
  });
</script>

<div class="border rounded-lg p-2 {COLOR_CLASSES[color].border} {COLOR_CLASSES[color].bg} {disabled ? 'opacity-50' : ''}">
  <!-- Line 1: Label, Buttons + Step Size, Servo/Zero Stack -->
  <div class="flex items-center gap-3">
    <!-- Left: Axis Label -->
    <h4 class="font-medium text-sm {COLOR_CLASSES[color].text} min-w-15">{label}</h4>

    <!-- Middle: Slider Buttons and Step Size -->
    <div class="flex flex-col gap-1">
      <div class="flex items-center gap-2 flex-1">
        <!-- Negative Movement Button -->
        <Button
          variant="outline"
          size="sm"
          disabled={movementDisabled || !servoEnabled}
          onclick={moveNegative}
          class="w-10 h-8 p-0 {COLOR_CLASSES[color].button}"
        >
          -
        </Button>

        <!-- Step Size Display -->

        <div class="flex items-center">
          <Input
            bind:value={inputValue}
            onchange={handleInputChange}
            disabled={movementDisabled || !servoEnabled}
            class="text-center font-mono text-sm h-8 flex-1"
            placeholder="0"
          />
          <span class="text-xs w-4 ml-1">{unit}</span>
        </div>
        <!-- Positive Movement Button -->
        <Button
          variant="outline"
          size="sm"
          disabled={movementDisabled || !servoEnabled}
          onclick={movePositive}
          class="w-10 h-8 p-0 {COLOR_CLASSES[color].button}"
        >
          +
        </Button>

      </div>
    </div>

    <!-- Right: Servo and Zero Buttons Stacked -->
    <div class="flex flex-col gap-1">
      <!-- Servo Control -->
      <button
        type="button"
        aria-pressed={servoEnabled}
        disabled={disabled || servoTogglePending}
        onclick={toggleServo}
        class="inline-flex min-w-17.5 h-6 items-center justify-center gap-1 rounded-md border text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 {servoEnabled ? 'border-green-500 bg-green-500 text-white hover:bg-green-600' : 'border-red-500 bg-red-500 text-white hover:bg-red-600'}"
        aria-label={`Toggle servo for ${label}`}
      >
        {#if servoTogglePending}
          <Loader2 class="size-3 mr-1 animate-spin" />
        {:else}
          <Power class="size-3 mr-1" />
        {/if}
        {servoEnabled ? 'ON' : 'OFF'}
      </button>

      <!-- Zero Button -->
      <Button
        variant="outline"
        size="sm"
        disabled={disabled || !servoEnabled}
        onclick={zeroAxis}
        class="w-full h-6 p-0 text-xs bg-muted/30 hover:bg-muted/50 border-muted-foreground/20"
      >
        Zero
      </Button>
    </div>
  </div>

  <div class="mt-2 flex items-center justify-end gap-1.5 border-t border-current/10 pt-2">
    <label for={`axis-speed-${axisKey}`} class="text-xs text-muted-foreground">Speed (max 255)</label>
    <Input id={`axis-speed-${axisKey}`} type="number" min="1" max="255" step="1" bind:value={speedDraft}
      class="h-7 w-16 px-1 text-center text-xs" aria-label={`Maximum speed percentage for ${label}`}
      disabled={speedSaving || disabled}
      onfocus={() => speedInputFocused = true}
      onblur={() => speedInputFocused = false}
      onkeydown={(event) => {
        if (event.key === 'Enter' && !speedSaving && !disabled) {
          event.preventDefault();
          void saveSpeedPercent();
        }
      }} />
    <span class="sr-only">Current speed: {speedPercent}%</span>
  </div>


</div> 
