<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { onMount, onDestroy } from 'svelte';
  import { MarkerAxisFactory } from '$lib/painters/axes/marker-axis-factory';
  import { AxesManager, type HandleConfig, type AxisChangeEvent, type MarkerClickEvent, type LinearAxisParams, type TiltedCircleAxisParams } from '$lib/painters/axes';
  import type { JogTabsProps } from '../types/jog-panel.types';

  interface Props {
    stepSize: JogTabsProps['stepSize'];
    isMoving: boolean;
    lastError: string | null;
    onStepSizeChange: (stepSize: JogTabsProps['stepSize']) => void;
    onAxisMove: (axis: string, value: number) => void;
    onErrorDismiss?: () => void;
  }

  let { isMoving, lastError, onAxisMove, onErrorDismiss }: Props = $props();

  // Canvas setup
  let canvas: HTMLCanvasElement;
  let axesManager: AxesManager;
  const canvasWidth = 420;
  const canvasHeight = 420;
  const tiltAngle = 15;
  const axisLength = 175;

  // Current axis values for display
  let axisValues = $state<Record<string, number>>({
    x: 0, y: 0, z: 0, rz: 0
  });

  function handleAxisChange(event: AxisChangeEvent) {
    // Always update visual state immediately for responsive feedback
    axisValues[event.axisName] = event.value;
    console.log('World jog axis change:', event.axisName, event.value);
    
    // Call onAxisMove which will handle the isMoving check at the parent level
    // This ensures the canvas is always responsive while respecting server state
    onAxisMove(event.axisName, event.value);
  }

  function handleMarkerClick(event: MarkerClickEvent) {
    console.log('World jog marker click:', event);
    
    // Update visual state
    axisValues[event.axisName] = event.stepValue;
    
    // Call the movement API directly with the step value
    onAxisMove(event.axisName, event.stepValue);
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
    
    axesManager = new AxesManager(canvas, handleAxisChange);
    
    const centerX = canvasWidth / 2;
    const centerY = canvasHeight / 2;
    
    const defaultHandleConfig: HandleConfig = {
      radius: 8,
      strokeWidth: 4,
      color: '#dc2626',
      relPosition: 0,
      animationDuration: 400
    };
    
    const hAngle = tiltAngle * Math.PI / 180;
    const axCoords = getAxesCoords(hAngle, [centerX, centerY], axisLength);
    
    // Create X axis (horizontal)
    const xAxisParams: LinearAxisParams = {
      type: 'linear',
      start: axCoords.x[0],
      end: axCoords.x[1]
    };
    const xAxis = MarkerAxisFactory.createAxis(
      'x',
      'X',
      '#dc2626', // Red
      xAxisParams,
      { ...defaultHandleConfig, color: '#dc2626' },
      handleAxisChange,
      handleMarkerClick
    );

    // Create Y axis
    const yAxisParams: LinearAxisParams = {
      type: 'linear',
      start: axCoords.y[0],
      end: axCoords.y[1]
    };
    const yAxis = MarkerAxisFactory.createAxis(
      'y',
      'Y',
      '#16a34a', // Green
      yAxisParams,
      { ...defaultHandleConfig, color: '#16a34a' },
      handleAxisChange,
      handleMarkerClick
    );
    
    // Create Z axis
    const zAxisParams: LinearAxisParams = {
      type: 'linear',
      start: axCoords.z[0],
      end: axCoords.z[1]
    };
    const zAxis = MarkerAxisFactory.createAxis(
      'z',
      'Z',
      '#2563eb', // Blue
      zAxisParams,
      { ...defaultHandleConfig, color: '#2563eb' },
      handleAxisChange,
      handleMarkerClick
    );
    
    // Create tilted circle axis for RZ
    const tiltedAxisRzParams: TiltedCircleAxisParams = {
      type: 'tiltedCircle',
      center: [centerX, centerY + 100],
      radius: 50,
      tiltAngle: tiltAngle + 30 - 90,
      startAngle: 150,
      endAngle: 390
    };
    const tiltedAxisRz = MarkerAxisFactory.createAxis(
      'rz',
      'RZ',
      '#9333ea', // Purple
      tiltedAxisRzParams,
      { ...defaultHandleConfig, color: '#9333ea' },
      handleAxisChange,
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

<div class="flex flex-col h-full gap-4">
  <!-- Canvas Area -->
  <div class="flex-1 flex flex-col items-center justify-center gap-4">
    <div class="w-full flex justify-center">
      <canvas
        bind:this={canvas}
        width={canvasWidth}
        height={canvasHeight}
        class="border border-muted-foreground/20 rounded-lg bg-white"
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
    Click markers to control robot movement. Each marker represents a step in that direction.
  </div>
</div> 