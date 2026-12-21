<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import * as AlertDialog from "$lib/components/ui/alert-dialog";
  import { Loader2, CheckCircle, Power } from '@lucide/svelte';
  import { onMount, onDestroy } from 'svelte';
  import { AxesManager, createWorldJogAxes, getGroupWorldType, type MarkerClickEvent, type WorldType } from '$lib/painters/axes';
  import type { JogTabsProps, WorldAxisName } from '../types/jog-panel.types';
  import { getStepSizeForAxis, getStepSizeDisplayText } from '$lib/config/jog-config';
  import { controllerStatus } from '$lib/stores/controller/runtime/status.svelte';
  import { motionService } from '$lib/services/motion.service';
  import { config } from '$lib/stores/controller/config.svelte';
  import type { AxisName } from '$lib/services/jog.service';
  import { uiConfig } from '$lib/stores/system/ui-config.svelte';

  interface Props {
    stepSize: JogTabsProps['stepSize'];
    isMoving: boolean;
    lastError: string | null;
    worldType?: WorldType;
    onStepSizeChange: (stepSize: JogTabsProps['stepSize']) => void;
    onAxisMove?: (axis: AxisName, value: number) => void;
    onWorldMove?: (axis: WorldAxisName, value: number) => void; // For world coordinate movements
    onErrorDismiss?: () => void;
  }

  let { stepSize, isMoving, lastError, worldType, onStepSizeChange, onAxisMove, onWorldMove, onErrorDismiss }: Props = $props();

  const effectiveWorldType = $derived(worldType ?? getGroupWorldType(config.configuration()?.groups?.[0]));
  const isZUp = $derived(
    effectiveWorldType === 'XYZRxyz' ||
    Boolean(config.configuration()?.groups?.[0]?.group_type && 'SerialDH' in config.configuration()!.groups![0].group_type!)
  );

  // Elegant Svelte 5 reactive pattern - access store's derived values directly
  // 1. Check Group 0 status (Robot) instead of all axes for world jog availability
  const isRobotGroupEnabled = $derived(controllerStatus.groupServoStatus());
  const group0Axes = $derived(config.configuration()?.groups?.[0]?.axs_idx_vec ?? [0, 1, 2, 3]);
  const disabledRobotAxes = $derived(
    controllerStatus.axesServoStatus()
      .map((enabled, index) => ({ enabled, index }))
      .filter(item => group0Axes.includes(item.index) && !item.enabled)
      .map(item => item.index)
  );

  // Canvas setup
  let canvas: HTMLCanvasElement;
  let axesManager: AxesManager;
  // Sourced from static UI config
  const canvasWidth = $derived(uiConfig.jog.drawing.canvasWidth);
  const canvasHeight = $derived(uiConfig.jog.drawing.canvasHeight);
  const tiltAngle = $derived(uiConfig.jog.drawing.tiltAngle);
  const axisLength = $derived(uiConfig.jog.drawing.axisLength);

  // Step size options for this tab
  const stepSizeOptions: JogTabsProps['stepSize'][] = ['small', 'medium', 'large'];

  // Servo dialog state
  let showServoDialog = $state(false);
  let isEnablingServos = $state(false);
  let pendingMovement: { axis: WorldAxisName; value: number } | null = null;

  function handleMarkerClick(event: MarkerClickEvent) {
    console.log('World jog marker click:', event);

    // Check if the ROBOT group is enabled
    if (!isRobotGroupEnabled) {
      // Store the pending movement
      const isLinear = ['x', 'y', 'z'].includes(event.axisName);
      const stepValue = getStepSizeForAxis(stepSize, isLinear);
      const movement = event.direction === 'positive' ? stepValue : -stepValue;

      pendingMovement = {
        axis: event.axisName as WorldAxisName,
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

    if (onWorldMove) {
      onWorldMove(event.axisName as WorldAxisName, movement);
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

  async function setGroupServos(enabled: boolean) {
    if (isEnablingServos) return;
    isEnablingServos = true;
    try {
      const response = await motionService.groupServo(0, enabled);
      if (!response.success) {
        console.error(`Failed to ${enabled ? 'enable' : 'disable'} world jog group servos:`, response.error);
      }
      // Let controller status polling report the confirmed state.
      await new Promise(resolve => setTimeout(resolve, 300));
    } catch (error) {
      console.error(`Error toggling world jog group servos ${enabled ? 'on' : 'off'}:`, error);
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

  function initializeAxes(type: WorldType) {
    if (!canvas) return;

    if (axesManager) {
      axesManager.dispose();
    }

    axesManager = new AxesManager(canvas);

    const axes = createWorldJogAxes(
      type,
      {
        canvasWidth,
        canvasHeight,
        tiltAngle,
        axisLength,
        isZUp,
        swapXY: Boolean(config.configuration()?.groups?.[0]?.group_type && 'SerialDH' in config.configuration()!.groups![0].group_type!)
      },
      handleMarkerClick
    );

    axes.forEach(axis => axesManager.addAxis(axis));
    axesManager.initialize();
  }

  // Reactively re-initialize axes when canvas, worldType, isZUp, or config dimensions change
  $effect(() => {
    const type = effectiveWorldType;
    const _zUp = isZUp;
    const _w = canvasWidth;
    const _h = canvasHeight;
    const _tilt = tiltAngle;
    const _len = axisLength;
    if (canvas) {
      initializeAxes(type);
    }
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
      <!-- Group servo controls and move-home action -->
      <div class="flex items-center gap-2">
        <button
          type="button"
          aria-pressed={isRobotGroupEnabled}
          disabled={isEnablingServos || isMoving}
          onclick={() => setGroupServos(!isRobotGroupEnabled)}
          class="inline-flex min-w-17.5 h-7 items-center justify-center gap-1 rounded-md border text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 {isRobotGroupEnabled ? 'border-green-500 bg-green-500 text-white hover:bg-green-600' : 'border-red-500 bg-red-500 text-white hover:bg-red-600'}"
          aria-label="Toggle robot group servo"
        >
          {#if isEnablingServos}
            <Loader2 class="size-3 mr-1 animate-spin" />
          {:else}
            <Power class="size-3 mr-1" />
          {/if}
          {isRobotGroupEnabled ? 'ON' : 'OFF'}
        </button>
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
