<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import * as AlertDialog from "$lib/components/ui/alert-dialog";
  import { Loader2, CheckCircle } from '@lucide/svelte';
  import { onMount, onDestroy } from 'svelte';
  import { SimpleAxisFactory } from '$lib/painters/axes/simple-axis-factory';
  import { AxesManager, type AxisChangeEvent, type MarkerClickEvent, type LinearAxisParams, type TiltedCircleAxisParams } from '$lib/painters/axes';
  import type { JogTabsProps } from '../types/jog-panel.types';
  import { getStepSizeForAxis, getStepSizeDisplayText } from '$lib/config/jog-config';
  import { controllerStatus } from '$lib/stores/controller/runtime/status.svelte';
  import { motionService } from '$lib/services/motion.service';
  import { config } from '$lib/stores/controller/config.svelte';
  import type { AxisName } from '$lib/services/jog.service';

  interface Props {
    stepSize: JogTabsProps['stepSize'];
    isMoving: boolean;
    lastError: string | null;
    onStepSizeChange: (stepSize: JogTabsProps['stepSize']) => void;
    onAxisMove: (axis: AxisName, value: number) => void;
    onWorldMove?: (axis: string, value: number) => void; // For world coordinate movements
    onErrorDismiss?: () => void;
  }

  let { stepSize, isMoving, lastError, onStepSizeChange, onAxisMove, onWorldMove, onErrorDismiss }: Props = $props();

  // Elegant Svelte 5 reactive pattern - access store's derived values directly
  // 1. Check Group 0 status (Robot) instead of all axes for world jog availability
  const isRobotGroupEnabled = $derived(controllerStatus.groupServoStatus());
  const disabledRobotAxes = $derived(
    controllerStatus.axesServoStatus()
      .map((enabled, index) => ({ enabled, index }))
      .filter(item => item.index < 4 && !item.enabled) 
      .map(item => item.index)
  );

  // Canvas setup
  let canvas: HTMLCanvasElement;
  let axesManager: AxesManager;
  const canvasWidth = 400;
  const canvasHeight = 400;
  const tiltAngle = 15;
  const axisLength = 175;

  // Step size options for this tab
  const stepSizeOptions: JogTabsProps['stepSize'][] = ['small', 'medium', 'large'];

  // Servo dialog state
  let showServoDialog = $state(false);
  let isEnablingServos = $state(false);
  let pendingMovement: { axis: string; value: number } | null = null;

  function handleMarkerClick(event: MarkerClickEvent) {
    console.log('World jog marker click:', event);
    
    // Check if the ROBOT group is enbalbed
    if (!isRobotGroupEnabled) {
      // Store the pending movement
      const isLinear = ['x', 'y', 'z'].includes(event.axisName);
      const stepValue = getStepSizeForAxis(stepSize, isLinear);
      const movement = event.direction === 'positive' ? stepValue : -stepValue;
      
      pendingMovement = {
        axis: event.axisName,
        value: movement
      };
      
      // Show dialog
      showServoDialog = true;
      return;
    }
    
    // All servos enabled, proceed with movement
    executeMovement(event);
  }


    async function handleGroupMoveHome() { 
      isMoving = true;
        console.log('Starting move home operation...');

    try {
      await motionService.groupMoveHome(0);
      console.log('All alarms cleared successfully');
    } catch (error) {
      console.error('Failed to clear alarms:', error);
      alert('Failed to clear alarms. Please try again or contact support.');
    } finally {
      isMoving = false;
    }
  }


  function executeMovement(event: MarkerClickEvent) {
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

  async function enableAllServos() {
  isEnablingServos = true;
  try {
    // FIX: Target only Group 0 (the Delta Robot)
    // This command ignores Axis 4 automatically.
    const response = await motionService.groupServo(0, true);
    
    if (!response.success) {
      console.error('Failed to enable robot group:', response.error);
    }

    // Wait a bit for status to update
    await new Promise(resolve => setTimeout(resolve, 300));
  } catch (error) {
    console.error('Error enabling group servos:', error);
  } finally {
    isEnablingServos = false;
  }
}


  function handleDialogAccept() {
    // Check if all servos are enabled now
    if (isRobotGroupEnabled) {
      // Execute pending movement if any
      if (pendingMovement) {
        if (onWorldMove) {
          onWorldMove(pendingMovement.axis, pendingMovement.value);
        } else {
          onAxisMove(pendingMovement.axis, pendingMovement.value);
        }
        pendingMovement = null;
      }
      showServoDialog = false;
    }
  }

  function handleDialogCancel() {
    pendingMovement = null;
    showServoDialog = false;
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
      tiltAngle: tiltAngle + 15 + 90, // The canvas tiltAngle, then 
      startAngle: 0,
      endAngle: 180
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
    <div class="flex flex-row items-end justify-between mb-2">
      <!-- Move Home Button -->
      <div>
        <Button
          disabled={isMoving}
          onclick={() => handleGroupMoveHome()}
          class="bg-background text-foreground border border-border hover:bg-muted"
        >
          Move home
        </Button>
      </div>
      
      <!-- Step size controls -->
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
        class="border border-border rounded-lg bg-background"
      ></canvas>
    </div>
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

<!-- Servo Enable Confirmation Dialog -->
<AlertDialog.Root bind:open={showServoDialog}>
  <AlertDialog.Content>
    <AlertDialog.Header>
      <AlertDialog.Title>World Axis Servos Not Enabled</AlertDialog.Title>
      <AlertDialog.Description>
        {#if disabledRobotAxes.length > 0}
          <div class="space-y-3">
            <p>The following axis servos are currently disabled:</p>
            <div class="flex flex-wrap gap-2">
              {#each disabledRobotAxes as axisIndex}
                <span class="px-2 py-1 bg-destructive/10 text-destructive rounded text-sm font-medium">
                  Axis {axisIndex}
                </span>
              {/each}
            </div>
            <p class="text-sm text-muted-foreground">
              All servos must be enabled to use world jog controls.
            </p>
          </div>
        {:else}
          <p>All servos are enabled. You can proceed with world jog.</p>
        {/if}
      </AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Footer class="flex flex-col gap-2 sm:flex-row">
      <AlertDialog.Cancel onclick={handleDialogCancel}>Cancel</AlertDialog.Cancel>
      {#if disabledRobotAxes.length > 0}
        <Button
          onclick={enableAllServos}
          disabled={isEnablingServos}
          class="bg-primary hover:bg-primary/90"
        >
          {#if isEnablingServos}
            <Loader2 class="mr-2 h-4 w-4 animate-spin" />
            Enabling...
          {:else}
            Enable All Servos
          {/if}
        </Button>
      {/if}
      <AlertDialog.Action
        onclick={handleDialogAccept}
        disabled={disabledRobotAxes.length > 0 || isEnablingServos}
        class="bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {#if isRobotGroupEnabled}
          <CheckCircle class="mr-2 h-4 w-4" />
          Accept & Continue
        {:else}
          Accept
        {/if}
      </AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>
