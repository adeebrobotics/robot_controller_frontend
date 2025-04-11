<script lang="ts">
  import { onMount, onDestroy, createEventDispatcher } from 'svelte';
  import {
    DEFAULT_AXIS_CONFIG,
    type AxisConfig,
    type AxisHandleState,
    initializeHandles,
    drawAxes,
    getCanvasCoordinates,
    updateHandlePosition,
    findActiveHandle
  } from '$lib/painters/axes_drawer_component';

  // Props
  export let width = 400;
  export let height = 200;
  export let padding = 25;
  export let handleRadius = 8;
  export let axisStrokeWidth = 4;
  export let axisConfig = DEFAULT_AXIS_CONFIG;
  export let initialValues = { x: 0.5, y: 0.5, z: 0.5 };

  // Internal state
  let canvas: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D;
  let handles: AxisHandleState[] = [];
  let activeHandleIndex = -1;
  let canvasReady = false;
  
  // Event dispatcher for value changes
  const dispatch = createEventDispatcher<{
    change: { axis: 'x' | 'y' | 'z', value: number };
  }>();

  onMount(() => {
    if (canvas) {
      ctx = canvas.getContext('2d');
      
      // Initialize handles with provided initial values
      handles = initializeHandles(axisConfig, width, height, padding);
      
      // Apply initial values if provided
      handles.forEach(handle => {
        const initialValue = initialValues[handle.id];
        if (initialValue !== undefined) {
          handle.value = initialValue;
          handle.x = padding + (width - padding * 2) * initialValue;
        }
      });
      
      canvasReady = true;
      draw();
    }
  });

  // Draw function
  function draw() {
    if (ctx && canvasReady) {
      drawAxes(ctx, handles, width, padding, handleRadius, axisStrokeWidth);
    }
  }

  // Event handlers
  function handleMouseDown(event: MouseEvent | TouchEvent) {
    if (!canvasReady) return;
    
    const pos = getCanvasCoordinates(event, canvas);
    activeHandleIndex = findActiveHandle(handles, pos, handleRadius);
    
    if (activeHandleIndex !== -1) {
      handles[activeHandleIndex].isDragging = true;
      canvas.style.cursor = 'grabbing';
      
      // Add event listeners to window
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleMouseMove, { passive: false });
      window.addEventListener('touchend', handleMouseUp);
      
      // Prevent default behavior
      event.preventDefault();
      draw();
    }
  }

  function handleMouseMove(event: MouseEvent | TouchEvent) {
    if (activeHandleIndex === -1 || !canvasReady) return;
    
    event.preventDefault();
    
    const pos = getCanvasCoordinates(event, canvas);
    const handle = handles[activeHandleIndex];
    const axisStartX = padding;
    const axisLength = width - padding * 2;
    
    updateHandlePosition(handle, pos.x, axisStartX, axisLength);
    
    // Dispatch change event
    dispatch('change', { axis: handle.id, value: handle.value });
    
    draw();
  }

  function handleMouseUp() {
    if (activeHandleIndex !== -1 && canvasReady) {
      handles[activeHandleIndex].isDragging = false;
      activeHandleIndex = -1;
      canvas.style.cursor = 'grab';
      
      // Remove event listeners
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleMouseMove);
      window.removeEventListener('touchend', handleMouseUp);
      
      draw();
    }
  }

  // Clean up event listeners on component destroy
  onDestroy(() => {
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
    window.removeEventListener('touchmove', handleMouseMove);
    window.removeEventListener('touchend', handleMouseUp);
  });

  // Reactive statement to redraw when props change
  $: if (canvasReady && ctx) {
    draw();
  }

  // Method to update axis values programmatically
  export function setAxisValue(axis: 'x' | 'y' | 'z', value: number) {
    const handleIndex = handles.findIndex(h => h.id === axis);
    if (handleIndex !== -1) {
      const handle = handles[handleIndex];
      const axisStartX = padding;
      const axisLength = width - padding * 2;
      
      handle.value = value;
      handle.x = axisStartX + axisLength * value;
      
      draw();
    }
  }

  // Method to get current axis values
  export function getAxisValues() {
    const values = {};
    handles.forEach(handle => {
      values[handle.id] = handle.value;
    });
    return values;
  }
</script>

<div class="axes-control">
  <canvas
    bind:this={canvas}
    width={width}
    height={height}
    on:mousedown={handleMouseDown}
    on:touchstart={handleMouseDown}
    style="cursor: grab; touch-action: none;"
  ></canvas>
  
  <div class="axis-values">
    {#each handles as handle}
      <div class="axis-value">
        <span class="axis-label" style="color: {handle.color}">{handle.id.toUpperCase()}</span>
        <span class="value-display">{handle.value.toFixed(2)}</span>
      </div>
    {/each}
  </div>
</div>

<style>
  .axes-control {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
  }
  
  canvas {
    display: block;
    background-color: white;
    border-radius: 0.5rem;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);
  }
  
  .axis-values {
    display: flex;
    gap: 1rem;
    margin-top: 0.5rem;
  }
  
  .axis-value {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  
  .axis-label {
    font-weight: 600;
    min-width: 20px;
    text-align: center;
  }
  
  .value-display {
    font-size: 0.875rem;
    color: #4b5563;
    min-width: 50px;
    text-align: right;
  }
</style>
