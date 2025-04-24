<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { Separator } from "$lib/components/ui/separator";
  import * as AlertDialog from "$lib/components/ui/alert-dialog";
  import { controller } from "$lib/stores/controller";
  import { createEventDispatcher } from 'svelte';
  
  // Setup event dispatcher for communicating with parent component
  const dispatch = createEventDispatcher<{
    selectItem: { id: number };
    returnToList: void;
  }>();
  
  // Optional prop to receive selected item ID from parent
  export let selectedItemId: number | null = null;
  
  // Get controller data from the store
  let controllerData;
  const unsubscribe = controller.subscribe(value => {
    controllerData = value;
  });
  
  // Cleanup subscription when component is destroyed
  import { onDestroy } from 'svelte';
  onDestroy(unsubscribe);
  
  // Edit mode state
  let editMode = false;
  
  // Confirmation dialog state
  let axisToRemove: number | null = null;
  let alertDialogOpen = false;
  
  // Define interface for axis data
  interface AxisConfig {
    id: number;
    name: string;
    enco_offst: number;
    enco_resol: number;
    gear_ratio: number;
    slv_idx: number;
    linear: boolean;
    min_pos?: number;
    max_pos?: number;
  }

  // Initialize axes from controller data
  let axes: AxisConfig[] = [];
  $: if (controllerData?.axes) {
    axes = controllerData.axes.map((axis: any, index: number) => ({
      id: index,
      name: `Axis ${index + 1}`,
      enco_offst: axis.enco_offst,
      enco_resol: axis.enco_resol,
      gear_ratio: axis.gear_ratio,
      slv_idx: axis.slv_idx,
      linear: axis.linear,
      min_pos: axis.min_pos,
      max_pos: axis.max_pos
    }));
  }

  // Get selected axis based on ID from parent
  $: selectedAxis = selectedItemId !== null ? axes.find(a => a.id === selectedItemId) || null : null;
  
  // Create a working copy for editing
  $: editingAxis = selectedAxis ? { ...selectedAxis } : null;
  
  // Store original values for detecting changes
  let originalAxisConfig: AxisConfig | null = null;
  
  // Check if form has been modified
  $: formChanged = editingAxis && originalAxisConfig ? 
                   JSON.stringify(editingAxis) !== JSON.stringify(originalAxisConfig) : 
                   false;
  
  // Reset axisToRemove when alertDialogOpen becomes false
  $: if (alertDialogOpen === false && axisToRemove !== null) {
    axisToRemove = null;
  }

  // Reset component state when selectedItemId becomes null (dialog closed)
  $: if (selectedItemId === null) {
    resetComponentState();
  }

  // Function to reset component state
  function resetComponentState(): void {
    editMode = false;
    originalAxisConfig = null;
    editingAxis = null;
  }

  function showAxisConfig(axis: AxisConfig): void {
    dispatch('selectItem', { id: axis.id });
    // Store original config for comparison
    originalAxisConfig = { ...axis };
    // Start in view mode
    editMode = false;
  }
  
  function editAxisConfig(axis: AxisConfig, event: Event): void {
    // Prevent the event from bubbling up to parent elements
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    
    dispatch('selectItem', { id: axis.id });
    // Store original config for comparison
    originalAxisConfig = { ...axis };
    // Start directly in edit mode
    editMode = true;
  }

  function returnToList(): void {
    // If in edit mode with changes, confirm before leaving
    if (editMode && formChanged) {
      if (confirm('You have unsaved changes. Discard changes?')) {
        dispatch('returnToList');
      }
    } else {
      dispatch('returnToList');
    }
  }

  function addNewAxis(): void {
    const newAxis: AxisConfig = { 
      id: axes.length,
      name: `Axis ${axes.length + 1}`,
      enco_offst: 0,
      enco_resol: 1048576,
      gear_ratio: 50.0,
      slv_idx: axes.length,
      linear: false,
      min_pos: -45.0,
      max_pos: 90.0
    };
    
    // Add temporarily and select it
    axes = [...axes, newAxis];
    showAxisConfig(newAxis);
    // Start in edit mode for new axes
    editMode = true;
  }

  function toggleEditMode(): void {
    if (editMode && formChanged) {
      // Save configuration if in edit mode with changes
      saveAxisConfig();
    } else {
      // Toggle edit mode
      editMode = !editMode;
    }
  }

  function saveAxisConfig(): void {
    if (!editingAxis) return;
    
    const index = axes.findIndex(a => a.id === editingAxis.id);
    
    if (index >= 0) {
      // Update existing axis
      axes[index] = { ...editingAxis };
      
      // Update controller store
      controller.update(current => {
        const newAxes = [...current.axes];
        newAxes[index] = {
          enco_offst: editingAxis.enco_offst,
          enco_resol: editingAxis.enco_resol,
          gear_ratio: editingAxis.gear_ratio,
          slv_idx: editingAxis.slv_idx,
          linear: editingAxis.linear,
          min_pos: editingAxis.min_pos,
          max_pos: editingAxis.max_pos
        };
        return { ...current, axes: newAxes };
      });
    }
    
    // Update original values after saving
    originalAxisConfig = { ...editingAxis };
    
    // Exit edit mode
    editMode = false;
  }

  function confirmRemoveAxis(id: number, event: Event): void {
    // Prevent the event from bubbling up to parent elements
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    
    // Only allow removing the last axis
    if (id === axes[axes.length - 1].id) {
      axisToRemove = id;
      alertDialogOpen = true;
    }
  }
  
  function removeAxis(): void {
    if (axisToRemove !== null) {
      // Filter out the axis to remove
      axes = axes.filter(axis => axis.id !== axisToRemove);
      
      // Update controller store
      controller.update(current => ({
        ...current,
        axes: current.axes.filter((_, index) => index !== axisToRemove)
      }));
      
      // Close the dialog and reset state
      alertDialogOpen = false;
      axisToRemove = null;
      
      // Return to list view - delay this slightly to ensure dialog is closed first
      setTimeout(() => {
        dispatch('returnToList');
      }, 50);
    }
  }
  
  function handleAlertDialogChange(open: boolean): void {
    alertDialogOpen = open;
    // If dialog is closed without removing, reset the axisToRemove
    if (!open && axisToRemove !== null) {
      axisToRemove = null;
    }
  }
  
  function resetAxisConfig(): void {
    if (originalAxisConfig && editingAxis) {
      // Create a new object to trigger reactivity
      editingAxis = { ...originalAxisConfig };
    }
  }
</script>

{#if selectedItemId === null}
  <!-- List View -->
  <div class="grid gap-4 py-4">
    <div class="grid gap-2">
      <div class="flex justify-between items-center">
        <h3 class="text-lg font-medium">Configured Axes</h3>
        <Button size="sm" variant="outline" on:click={addNewAxis}>Add Axis</Button>
      </div>
      
      {#each axes as axis, index}
        <div 
          class="border rounded-md p-3 grid gap-2 cursor-pointer hover:bg-muted/50" 
          on:click={() => showAxisConfig(axis)}
          on:keydown={(e) => { if (e.key === 'Enter' || e.key === ' ') showAxisConfig(axis); }}
          tabindex="0"
          role="button"
          aria-label="Configure {axis.name}"
        >
          <div class="flex justify-between items-center">
            <h4 class="font-medium">{axis.name}</h4>
            <div class="flex gap-2">
              <Button size="sm" variant="outline" on:click={(e) => { 
                e.stopPropagation(); 
                e.preventDefault();
                editAxisConfig(axis, e); 
                return false;
              }}>Edit</Button>
              {#if index === axes.length - 1}
                <AlertDialog.Root bind:open={alertDialogOpen}>
                  <AlertDialog.Trigger asChild>
                    <Button 
                      size="sm" 
                      variant="destructive" 
                      on:click={(e) => { 
                        e.stopPropagation(); 
                        e.preventDefault();
                        confirmRemoveAxis(axis.id, e);
                        return false;
                      }}
                    >
                      Remove
                    </Button>
                  </AlertDialog.Trigger>
                  <AlertDialog.Portal>
                    <AlertDialog.Overlay class="fixed inset-0 bg-black/50" />
                    <AlertDialog.Content class="fixed left-[50%] top-[50%] max-h-[85vh] w-[90vw] max-w-[500px] translate-x-[-50%] translate-y-[-50%] rounded-[6px] bg-white p-[25px] shadow-[hsl(206_22%_7%_/_35%)_0px_10px_38px_-10px,_hsl(206_22%_7%_/_20%)_0px_10px_20px_-15px] focus:outline-none">
                      <AlertDialog.Header>
                        <AlertDialog.Title class="text-lg font-semibold">
                          Remove Axis
                        </AlertDialog.Title>
                        <AlertDialog.Description class="text-muted-foreground mt-2">
                          Are you sure you want to remove this axis? This action cannot be undone.
                        </AlertDialog.Description>
                      </AlertDialog.Header>
                      <AlertDialog.Footer class="mt-4 flex justify-end gap-3">
                        <AlertDialog.Cancel asChild>
                          <Button size="sm" variant="outline">Keep Axis</Button>
                        </AlertDialog.Cancel>
                        <AlertDialog.Action asChild>
                          <Button size="sm" variant="destructive" on:click={removeAxis}>Remove Axis</Button>
                        </AlertDialog.Action>
                      </AlertDialog.Footer>
                    </AlertDialog.Content>
                  </AlertDialog.Portal>
                </AlertDialog.Root>
              {/if}
            </div>
          </div>
          <div class="text-sm text-muted-foreground">
            <p>Slave Index: {axis.slv_idx}</p>
            <p>Encoder Offset: {axis.enco_offst}</p>
            <p>Encoder Resolution: {axis.enco_resol}</p>
            <p>Gear Ratio: {axis.gear_ratio}</p>
            <p>Type: {axis.linear ? 'Linear' : 'Rotary'}</p>
            {#if axis.min_pos !== undefined && axis.max_pos !== undefined}
              <p>Position Limits: {axis.min_pos}° to {axis.max_pos}°</p>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  </div>
{:else}
  <!-- Edit View -->
  <div class="grid gap-4 py-4">
    <!-- Back Button -->
    <div class="flex justify-between items-center">
      <Button size="sm" variant="outline" on:click={returnToList}>← Back to List</Button>
      <div class="flex gap-2">
        <Button size="sm" variant={editMode ? 'outline' : 'default'} on:click={toggleEditMode}>
          {editMode ? 'Save' : 'Edit'}
        </Button>
        {#if editMode}
          <Button size="sm" variant="outline" on:click={resetAxisConfig}>Reset</Button>
        {/if}
      </div>
    </div>

    {#if editingAxis}
      <div class="grid gap-6">
        <!-- Encoder Offset -->
        <div class="grid gap-2">
          <Label>Encoder Offset:</Label>
          <Input 
            type="number" 
            bind:value={editingAxis.enco_offst}
            disabled={!editMode}
          />
        </div>

        <!-- Encoder Resolution -->
        <div class="grid gap-2">
          <Label>Encoder Resolution:</Label>
          <Input 
            type="number" 
            bind:value={editingAxis.enco_resol}
            disabled={!editMode}
          />
        </div>

        <!-- Gear Ratio -->
        <div class="grid gap-2">
          <Label>Gear Ratio:</Label>
          <Input 
            type="number" 
            bind:value={editingAxis.gear_ratio}
            disabled={!editMode}
          />
        </div>

        <!-- Slave Index -->
        <div class="grid gap-2">
          <Label>Slave Index:</Label>
          <Input 
            type="number" 
            bind:value={editingAxis.slv_idx}
            disabled={!editMode}
          />
        </div>

        <!-- Linear/Rotary Type -->
        <div class="grid gap-2">
          <Label>Axis Type:</Label>
          <div class="flex items-center">
            <input
              type="checkbox"
              bind:checked={editingAxis.linear}
              disabled={!editMode}
              class="mr-2"
            />
            <span class="text-sm text-muted-foreground">Linear Axis</span>
          </div>
        </div>

        <!-- Position Limits -->
        <div class="grid gap-2">
          <Label>Position Limits:</Label>
          <div class="flex gap-4">
            <div class="flex-1">
              <Label>Min (degrees):</Label>
              <Input 
                type="number" 
                bind:value={editingAxis.min_pos}
                disabled={!editMode}
              />
            </div>
            <div class="flex-1">
              <Label>Max (degrees):</Label>
              <Input 
                type="number" 
                bind:value={editingAxis.max_pos}
                disabled={!editMode}
              />
            </div>
          </div>
        </div>
      </div>
    {/if}
  </div>
{/if}
