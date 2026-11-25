<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import AxisSlider from './AxisSlider.svelte';
  import type { JogTabsProps } from '../types/jog-panel.types';
  import { getAxisConfig, getStepSizeForAxis, getStepSizeDisplayText } from '$lib/config/jog-config';
  import type { AxisName } from '$lib/services/jog.service';

  interface Props {
    stepSize: JogTabsProps['stepSize'];
    axisSettings: JogTabsProps['axisSettings'];
    currentPosition: JogTabsProps['currentPosition'];
    isMoving: boolean;
    lastError: string | null;
    servoControls: {
      individualAxes: boolean[];
      worldGroupEnabled: boolean;
      isOperating: boolean;
    };
    onStepSizeChange: (stepSize: JogTabsProps['stepSize']) => void;
    onAxisMove: (axis: AxisName, value: number) => void;
    onErrorDismiss?: () => void;
    onAxisServoToggle: (axisIndex: number, enabled: boolean) => void;
  }

  let { stepSize, axisSettings, currentPosition, isMoving, lastError, servoControls, onStepSizeChange, onAxisMove, onErrorDismiss, onAxisServoToggle }: Props = $props();

  // Reactive axis configuration from controller store
  const axisConfig = $derived(getAxisConfig());

  // Step size options for this tab
  const stepSizeOptions: JogTabsProps['stepSize'][] = ['small', 'medium', 'large'];

  function handleSliderMove(axis: string, value: number) {
    console.log('Axis slider move:', axis, value);
    onAxisMove(axis, value);
  }
</script>

<div class="flex flex-col h-full gap-2">
  <!-- Step Size Controls -->
  <div class="w-full px-2">
    <div class="flex flex-col items-end">
      <div class="text-xs text-muted-foreground mb-1 font-medium">Axis Step Size</div>
      <div class="flex gap-2">
        {#each stepSizeOptions as size}
          <Button 
            variant={stepSize === size ? 'default' : 'outline'} 
            disabled={isMoving}
            onclick={() => onStepSizeChange(size)}
          >
            <span class="text-xs ml-1">{getStepSizeDisplayText(size)}</span>
          </Button>
        {/each}
      </div>
    </div>
  </div>

  <!-- Axis Sliders -->
  <div class="flex-1 space-y-3">
    {#each axisConfig as axis, index}
      {@const axisSettingsForAxis = axisSettings[index]}
      <AxisSlider
        axisKey={axis.key}
        label={axis.label}
        color={axis.color}
        isLinear={axis.isLinear}
        stepSize={getStepSizeForAxis(stepSize, axis.isLinear)}
        currentValue={currentPosition[index] ?? 0}
        settings={axisSettingsForAxis}
        disabled={isMoving || !axisSettingsForAxis?.enabled}
        movementDisabled={!axisSettingsForAxis?.enabled}
        servoEnabled={servoControls.individualAxes[index] ?? false}
        onMove={handleSliderMove}
        onServoToggle={(enabled) => onAxisServoToggle(index, enabled)}
      />
    {/each}
  </div>

  <!-- Error Display -->
  {#if lastError}
    <div class="p-3 bg-destructive/10 border border-destructive rounded-md text-destructive text-sm flex items-start gap-2">
      <div class="flex-1">{lastError}</div>
      {#if onErrorDismiss}
        <button 
          onclick={onErrorDismiss}
          class="text-destructive hover:text-destructive/80 text-xs font-medium"
        >
          ✕
        </button>
      {/if}
    </div>
  {/if}

  <!-- Instructions -->
  <div class="text-xs text-muted-foreground p-2 bg-muted/30 rounded">
    Use + and - buttons for step movements. Enter values directly for precise positioning. Click Reset to return axis to zero.
  </div>
</div> 
