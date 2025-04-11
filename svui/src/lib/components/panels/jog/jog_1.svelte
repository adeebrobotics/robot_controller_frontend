<script lang="ts">
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button";
  import { Separator } from "$lib/components/ui/separator";
  import AxesControl from "$lib/components/axes-control/AxesControl.svelte";
  import { onMount } from "svelte";

  // Reference to the AxesControl component
  let axesControlRef;
  
  // Current axis values
  let axisValues = {
    x: 0.5,
    y: 0.5,
    z: 0.5
  };

  // Handle axis change events
  function handleAxisChange(event) {
    const { axis, value } = event.detail;
    axisValues[axis] = value;
  }

  // Reset all axes to center position
  function resetAxes() {
    axisValues = { x: 0.5, y: 0.5, z: 0.5 };
    
    // Update the component programmatically
    if (axesControlRef) {
      Object.entries(axisValues).forEach(([axis, value]) => {
        axesControlRef.setAxisValue(axis, value);
      });
    }
  }

  // Set random positions for all axes
  function randomizeAxes() {
    axisValues = {
      x: Math.random(),
      y: Math.random(),
      z: Math.random()
    };
    
    // Update the component programmatically
    if (axesControlRef) {
      Object.entries(axisValues).forEach(([axis, value]) => {
        axesControlRef.setAxisValue(axis, value);
      });
    }
  }

  // Custom axis configurations
  const customAxisConfig = [
    { id: 'x', color: '#ef4444', label: 'X' }, // Slightly different red
    { id: 'y', color: '#10b981', label: 'Y' }, // Slightly different green
    { id: 'z', color: '#3b82f6', label: 'Z' }  // Slightly different blue
  ];
</script>

<div class="bg-muted/50 relative flex w-full h-full flex-col rounded-xl p-4 gap-4">
  <Badge variant="outline" class="absolute right-3 top-3">Jog Control (New)</Badge>
  
  <div class="flex-1 flex flex-col items-center justify-center gap-4">
    <div class="w-full max-w-md">
      <h3 class="text-lg font-medium mb-2">Linear Axes Control</h3>
      <AxesControl 
        bind:this={axesControlRef}
        width={400} 
        height={200}
        initialValues={axisValues}
        axisConfig={customAxisConfig}
        on:change={handleAxisChange}
      />
    </div>
    
    <Separator class="my-2" />
    
    <div class="w-full max-w-md">
      <h3 class="text-lg font-medium mb-2">Current Values</h3>
      <div class="grid grid-cols-3 gap-4">
        {#each Object.entries(axisValues) as [axis, value]}
          <div class="bg-background rounded-md p-3 shadow-sm">
            <div class="text-sm font-medium" style="color: {customAxisConfig.find(a => a.id === axis).color}">
              Axis {axis.toUpperCase()}
            </div>
            <div class="text-2xl font-bold">
              {value.toFixed(2)}
            </div>
          </div>
        {/each}
      </div>
    </div>
    
    <div class="flex gap-4 mt-4">
      <Button variant="outline" on:click={resetAxes}>Reset to Center</Button>
      <Button variant="outline" on:click={randomizeAxes}>Randomize</Button>
    </div>
  </div>
</div>

<style>
  /* Add any component-specific styles here */
</style>
