<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { Toggle } from "$lib/components/ui/toggle/index.js";
  import * as AlertDialog from "$lib/components/ui/alert-dialog";
  import { Power } from '@lucide/svelte';
  import { onMount, onDestroy } from 'svelte';
  import { SimpleAxisFactory } from '$lib/painters/axes/simple-axis-factory';
  import { AxesManager, type AxisChangeEvent, type MarkerClickEvent, type LinearAxisParams, type TiltedCircleAxisParams } from '$lib/painters/axes';
  import type { JogTabsProps } from '../types/jog-panel.types';
  import { getStepSizeForAxis, getStepSizeDisplayText } from '$lib/config/jog-config';

  interface Props {
    stepSize: JogTabsProps['stepSize'];
    isMoving: boolean;
    lastError: string | null;
    servosEnabled: boolean;
    onStepSizeChange: (stepSize: JogTabsProps['stepSize']) => void;
    onAxisMove: (axis: string, value: number) => void;
    onWorldMove?: (axis: string, value: number) => void; // For world coordinate movements
    onErrorDismiss?: () => void;
    onServosToggle: (enabled: boolean) => void;
  }

  let { stepSize, isMoving, lastError, servosEnabled, onStepSizeChange, onAxisMove, onWorldMove, onErrorDismiss, onServosToggle }: Props = $props();

  // Canvas setup
  let canvas: HTMLCanvasElement;
  let axesManager: AxesManager;
  const canvasWidth = 400;
  const canvasHeight = 400;
  const tiltAngle = 15;
  const axisLength = 175;

  // Step size options for this tab
  const stepSizeOptions: JogTabsProps['stepSize'][] = ['small', 'medium', 'large'];

  // Confirmation dialog state
  let showServoConfirmation = $state(false);
  let pendingServoState: boolean | null = null;

  function handleMarkerClick(event: MarkerClickEvent) {
    console.log('World jog marker click:', event);
    
    // Get step value based on current step size and axis type
    const isLinear = ['x', 'y', 'z'].includes(event.axisName);
    const stepValue = getStepSizeForAxis(stepSize, isLinear);
    
    // Apply direction (positive or negative)
    const movement = event.direction === 'positive' ? stepValue : -stepValue;
    
    // Call the world movement API if available, otherwise fall back to axis movement
    if (onWorldMove) {
      onWorldMove(event.axisName, movement);
    } else {
      onAxisMove(event.axisName, movement);
    }
  }

  function handleServoToggle(enabled: boolean) {
    // If trying to turn off servos, show confirmation
    if (!enabled) {
      pendingServoState = enabled;
      showServoConfirmation = true;
    } else {
      // Turning on servos - proceed directly
      onServosToggle(enabled);
    }
  }

  function confirmServoToggle() {
    if (pendingServoState !== null) {
      onServosToggle(pendingServoState);
      pendingServoState = null;
    }
    showServoConfirmation = false;
  }

  function cancelServoToggle() {
    pendingServoState = null;
    showServoConfirmation = false;
  }

  function getAxesCoords(hAngle: number, center: [number, number], axisLength: number) {
    const l = axisLength;
    const ct = Math.cos(hAngle);
    const st = Math.sin(hAngle);
    const xAx: [number, number][] = [ [ center[0] - l * ct, center[1] - l * st ],
                  [ center[0] + l * ct, center[1] + l * st ] ];
    const yAx: [number, number][] = [ [ center[0] + l * ct, center[1] - l * st ],
                  [ center[0] - l * ct, center[1] + l * st ] ];
    const zAx: [number, number][] = [ [ center[0], center[1] - l ],
                  [ center[0], center[1] + l ] ];
    return {x: xAx, y: yAx, z: zAx};
  }

  function initializeAxes() {
    if (!canvas) return;
    
    axesManager = new AxesManager(canvas);
    
    const centerX = canvasWidth / 2;
    const centerY = canvasHeight / 2;
    
    const hAngle = tiltAngle * Math.PI / 180;
    const axCoords = getAxesCoords(hAngle, [centerX, centerY], axisLength);
    
    // Create X axis (horizontal)
    const xAxisParams: LinearAxisParams = {
      type: 'linear',
      start: axCoords.x[0],
      end: axCoords.x[1]
    };
    const xAxis = SimpleAxisFactory.createAxis(
      'x',
      'X',
      '#dc2626', // Red
      xAxisParams,
      undefined, // No axis change handler (only marker clicks)
      handleMarkerClick
    );

    // Create Y axis
    const yAxisParams: LinearAxisParams = {
      type: 'linear',
      start: axCoords.y[0],
      end: axCoords.y[1]
    };
    const yAxis = SimpleAxisFactory.createAxis(
      'y',
      'Y',
      '#16a34a', // Green
      yAxisParams,
      undefined,
      handleMarkerClick
    );
    
    // Create Z axis
    const zAxisParams: LinearAxisParams = {
      type: 'linear',
      start: axCoords.z[0],
      end: axCoords.z[1]
    };
    const zAxis = SimpleAxisFactory.createAxis(
      'z',
      'Z',
      '#2563eb', // Blue
      zAxisParams,
      undefined,
      handleMarkerClick
    );
    
    // Create tilted circle axis for RZ
    const tiltedAxisRzParams: TiltedCircleAxisParams = {
      type: 'tiltedCircle',
      center: [centerX, centerY + 100],
      radius: 80,
      tiltAngle: tiltAngle + 15 - 90, // The canvas tiltAngle, then 
      startAngle: 180,
      endAngle: 360
    };
    const tiltedAxisRz = SimpleAxisFactory.createAxis(
      'rz',
      'RZ',
      '#9333ea', // Purple
      tiltedAxisRzParams,
      undefined,
      handleMarkerClick
    );
    
    // Add axes to manager
    axesManager.addAxis(xAxis);
    axesManager.addAxis(yAxis);
    axesManager.addAxis(zAxis);
    axesManager.addAxis(tiltedAxisRz);
    
    // Initialize manager
    axesManager.initialize();
  }

  // Canvas initialization
  onMount(() => {
    initializeAxes();
  });

  onDestroy(() => {
    if (axesManager) {
      axesManager.dispose();
    }
  });
</script>

<div class="flex flex-col h-full gap-2">
  <!-- Controls -->
  <div class="w-full px-2">
    <div class="flex items-start justify-between gap-4 mb-2">
      <!-- Left side: Servo control -->
      <div class="flex flex-col items-start">
        <div class="text-xs text-muted-foreground mb-1 font-medium">All servos</div>
        <Toggle 
          pressed={servosEnabled}
          onPressedChange={handleServoToggle}
          size="sm"
          variant="servo"
          class="min-w-[90px]"
          aria-label="Toggle all servos"
        >
          <Power class="size-4 mr-2" />
          {servosEnabled ? 'ON' : 'OFF'}
        </Toggle>
      </div>
      
      <!-- Right side: Step size controls -->
      <div class="flex flex-col items-end">
        <div class="text-xs text-muted-foreground mb-1 font-medium">World Step Size</div>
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
  </div>

  <!-- Canvas Area -->
  <div class="flex-1 flex flex-col items-center justify-center gap-4">
    <div class="w-full flex justify-center">
      <canvas
        bind:this={canvas}
        width={canvasWidth}
        height={canvasHeight}
        class="border border-muted-foreground/20 rounded-lg bg-white {!servosEnabled ? 'opacity-50 cursor-not-allowed' : ''}"
        style="pointer-events: {servosEnabled ? 'auto' : 'none'};"
      ></canvas>
    </div>
    {#if !servosEnabled}
      <div class="text-sm text-muted-foreground text-center">
        Enable servos to use jog controls
      </div>
    {/if}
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
    Click arrow tips to move robot by selected step size. Select step size above to control movement distance.
  </div>
</div>

<!-- Servo Toggle Confirmation Dialog -->
<AlertDialog.Root bind:open={showServoConfirmation}>
  <AlertDialog.Content>
    <AlertDialog.Header>
      <AlertDialog.Title>Disable All Servos</AlertDialog.Title>
      <AlertDialog.Description>
        Are you sure you want to disable all servos? This will stop all motor control and may cause the robot to lose position. Make sure the robot is in a safe position before proceeding.
      </AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Footer>
      <AlertDialog.Cancel onclick={cancelServoToggle}>Cancel</AlertDialog.Cancel>
      <AlertDialog.Action onclick={confirmServoToggle} class="bg-red-600 hover:bg-red-700">
        Disable Servos
      </AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>
