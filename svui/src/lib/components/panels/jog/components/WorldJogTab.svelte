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
  import type { AxisName } from '$lib/services/jog.service';
  import { uiConfig } from '$lib/stores/system/ui-config.svelte';
  import PositionCard from './PositionCard.svelte';
  import WorldJog3D from './WorldJog3D.svelte';

  interface Props {
    stepSize: JogTabsProps['stepSize'];
    isMoving: boolean;
    lastError: string | null;
    worldType?: WorldType;
    groups: JogTabsProps['groups'];
    selectedGroupIndex: number;
    worldPosition: Record<string, number>;
    onMoveTo: (position: Record<string, number>) => void;
    onStepSizeChange: (stepSize: JogTabsProps['stepSize']) => void;
    onAxisMove?: (axis: AxisName, value: number) => void;
    onWorldMove?: (axis: WorldAxisName, value: number) => void; // For world coordinate movements
    onErrorDismiss?: () => void;
  }

  let { stepSize, isMoving, lastError, worldType, groups, selectedGroupIndex, worldPosition, onMoveTo, onStepSizeChange, onAxisMove, onWorldMove, onErrorDismiss }: Props = $props();

  const selectedGroup = $derived(groups[selectedGroupIndex]);
  const effectiveWorldType = $derived(worldType ?? getGroupWorldType(selectedGroup));
  // Z-up is the default UI/world frame. Delta's model is the one auxiliary
  // frame that flips Z downward; all other robot types use the vanilla view.
  const isZUp = $derived(!(selectedGroup?.group_type && 'Delta' in selectedGroup.group_type));

  // Elegant Svelte 5 reactive pattern - access store's derived values directly
  // 1. Check Group 0 status (Robot) instead of all axes for world jog availability
  const isRobotGroupEnabled = $derived(controllerStatus.groupServoStatus());
  const groupAxes = $derived(selectedGroup?.axs_idx_vec ?? []);
  const disabledRobotAxes = $derived(
    controllerStatus.axesServoStatus()
      .map((enabled, index) => ({ enabled, index }))
      .filter(item => groupAxes.includes(item.index) && !item.enabled)
      .map(item => item.index)
  );

  // Canvas setup
  let canvas = $state<HTMLCanvasElement>();
  let axesManager: AxesManager;
  let jogViewMode = $state<'static' | 'dynamic'>('static');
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
  let speedPercent = $state(100);
  let speedDraft = $state('100');
  let speedSaving = $state(false);
  let speedInputFocused = $state(false);

  function getCachedSpeed(groupIndex: number): number | undefined {
    const value = window.localStorage.getItem(`jog-world-speed-${groupIndex}`);
    if (value === null) return undefined;
    const percent = Number(value);
    return Number.isInteger(percent) && percent >= 1 && percent <= 255 ? percent : undefined;
  }

  function cacheSpeed(groupIndex: number, percent: number): void {
    window.localStorage.setItem(`jog-world-speed-${groupIndex}`, String(percent));
  }

  onMount(() => {
    void loadGroupSpeed(selectedGroupIndex);
    const interval = window.setInterval(() => void loadGroupSpeed(selectedGroupIndex), 5000);
    return () => window.clearInterval(interval);
  });

  async function loadGroupSpeed(groupIndex: number) {
    const cachedSpeed = getCachedSpeed(groupIndex);
    if (groupIndex === selectedGroupIndex && cachedSpeed !== undefined) {
      speedPercent = cachedSpeed;
      if (!speedInputFocused) speedDraft = String(cachedSpeed);
    }
    const result = await motionService.groupGetSpeedPercent(groupIndex);
    if (groupIndex === selectedGroupIndex && result.success && result.data !== undefined) {
      speedPercent = result.data;
      cacheSpeed(groupIndex, result.data);
      if (!speedInputFocused) speedDraft = String(result.data);
    }
  }

  async function saveGroupSpeed() {
    const percent = Number(speedDraft);
    if (!Number.isInteger(percent) || percent < 1 || percent > 255) return;
    speedSaving = true;
    try {
      const result = await motionService.groupSetSpeedPercent(selectedGroupIndex, percent);
      if (result.success) {
        speedPercent = percent;
        cacheSpeed(selectedGroupIndex, percent);
      }
    } finally {
      speedSaving = false;
    }
  }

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
      await motionService.groupMoveHome(selectedGroupIndex);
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
    const response = await motionService.groupServo(selectedGroupIndex, true);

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
      const response = await motionService.groupServo(selectedGroupIndex, enabled);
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
        swapXY: Boolean(selectedGroup?.group_type && 'SerialDH' in selectedGroup.group_type)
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
    if (canvas && jogViewMode === 'static') {
      initializeAxes(type);
    }
  });

  // Canvas binding can resolve after the first reactive pass when this tab is
  // mounted lazily by Tabs. Initialize again on the next paint to guarantee the
  // axes are drawn once the canvas is attached and visible.
  onMount(() => {
    const frame = requestAnimationFrame(() => {
      if (jogViewMode === 'static') initializeAxes(effectiveWorldType);
    });
    return () => cancelAnimationFrame(frame);
  });

  onDestroy(() => {
    if (axesManager) {
      axesManager.dispose();
    }
  });
</script>

<div class="flex flex-col h-full gap-2 touch-pan-y">
  <div class="rounded-lg border bg-card p-3 space-y-3">
    {#if groups.length > 1}
      <div class="flex flex-wrap items-center gap-2" aria-label="Select robot group">
        {#each groups as group, index}
          <Button variant={selectedGroupIndex === index ? 'default' : 'outline'}
            onclick={() => {
              controllerStatus.setSelectedGroupIndex(index);
              void loadGroupSpeed(index);
            }}>
            Group {index + 1} · {group.model_name ?? 'Robot'}
          </Button>
        {/each}
      </div>
    {/if}
    <div class="flex flex-wrap items-start justify-between gap-2">
      <PositionCard position={worldPosition} worldType={effectiveWorldType} {isMoving} onMoveTo={onMoveTo} />
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={isRobotGroupEnabled} disabled={isEnablingServos || isMoving}
          onclick={() => setGroupServos(!isRobotGroupEnabled)}
          class="inline-flex h-9 min-w-17.5 items-center justify-center gap-1 rounded-md border px-4 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 {isRobotGroupEnabled ? 'border-green-500 bg-green-500 text-white hover:bg-green-600' : 'border-red-500 bg-red-500 text-white hover:bg-red-600'}">
          {#if isEnablingServos}<Loader2 class="size-3 animate-spin" />{:else}<Power class="size-3" />{/if}
          {isRobotGroupEnabled ? 'ON' : 'OFF'}
        </button>
        <Button disabled={isMoving} onclick={handleGroupMoveHome}>Move home</Button>
        <div class="flex items-center gap-1.5 rounded-md border px-2 py-1">
          <label for="world-speed-percent" class="text-xs text-muted-foreground">Speed (max 255)</label>
          <input id="world-speed-percent" type="number" min="1" max="255" step="1" bind:value={speedDraft}
            aria-label="World jog group maximum speed percentage" disabled={speedSaving}
            onfocus={() => speedInputFocused = true}
            onblur={() => speedInputFocused = false}
            onkeydown={(event) => {
              if (event.key === 'Enter' && !speedSaving) {
                event.preventDefault();
                void saveGroupSpeed();
              }
            }}
            class="h-7 w-14 rounded border bg-background px-1 text-center text-xs" />
          <span class="sr-only">Current group speed: {speedPercent}%</span>
        </div>
      </div>
    </div>
  </div>
  <!-- Controls -->
  <div class="w-full px-2">
    <div class="flex flex-col gap-3 mb-2">
      <!-- Step size controls -->
      <div class="flex flex-col items-start gap-1">
        <div class="text-xs text-muted-foreground font-medium">World Step Size</div>
        <div class="flex flex-wrap gap-2">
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
  <div class="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-hidden">
    <div class="flex w-full items-center justify-between gap-2">
      <span class="text-xs font-medium text-muted-foreground">World axis view</span>
      <div class="inline-flex rounded-md border p-0.5" role="group" aria-label="World axis view mode">
        <Button size="sm" variant={jogViewMode === 'static' ? 'default' : 'ghost'} onclick={() => jogViewMode = 'static'}>Static 2D</Button>
        <Button size="sm" variant={jogViewMode === 'dynamic' ? 'default' : 'ghost'} onclick={() => jogViewMode = 'dynamic'}>Dynamic 3D</Button>
      </div>
    </div>
    <div class="w-full flex justify-center">
      {#if jogViewMode === 'static'}
        <canvas
          bind:this={canvas}
          width={canvasWidth}
          height={canvasHeight}
          class="max-w-full border border-border rounded-lg bg-background"
          style={`width: min(100%, ${canvasWidth}px); height: auto; max-height: min(45vh, ${canvasHeight}px); aspect-ratio: ${canvasWidth} / ${canvasHeight};`}
        ></canvas>
      {:else}
        <WorldJog3D worldType={effectiveWorldType} {isZUp} onMarkerClick={handleMarkerClick} />
      {/if}
    </div>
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
