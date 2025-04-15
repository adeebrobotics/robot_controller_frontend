<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { Separator } from "$lib/components/ui/separator";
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
  let showRemoveConfirmation = false;
  let axisToRemove: number | null = null;
  
  // Sample axes data (would come from controller in real implementation)
  let axes = [
    { 
      id: 1, 
      name: 'Axis 1', 
      encoderOffset: 4,
      gearRatio: 10,
      direction: 'Straight',
      networkIndex: 0
    },
    { 
      id: 2, 
      name: 'Axis 2', 
      encoderOffset: 0,
      gearRatio: 5,
      direction: 'Inverted',
      networkIndex: 1
    }
  ];

  // Define interface for axis data
  interface AxisConfig {
    id: number;
    name: string;
    encoderOffset: number;
    gearRatio: number;
    direction: string;
    networkIndex: number;
  }

  // Get selected axis based on ID from parent
  $: selectedAxis = selectedItemId ? axes.find(a => a.id === selectedItemId) || null : null;
  
  // Create a working copy for editing
  $: editingAxis = selectedAxis ? { ...selectedAxis } : null;
  
  // Store original values for detecting changes
  let originalAxisConfig: AxisConfig | null = null;
  
  // Check if form has been modified
  $: formChanged = editingAxis && originalAxisConfig ? 
                   JSON.stringify(editingAxis) !== JSON.stringify(originalAxisConfig) : 
                   false;

  function showAxisConfig(axis: AxisConfig): void {
    dispatch('selectItem', { id: axis.id });
    // Store original config for comparison
    originalAxisConfig = { ...axis };
    // Start in view mode
    editMode = false;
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
      id: axes.length + 1, 
      name: '',  
      encoderOffset: 0,
      gearRatio: 1,
      direction: 'Straight',
      networkIndex: axes.length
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
    } else {
      // Add new axis
      axes = [...axes, { ...editingAxis }];
    }
    
    // Update original values after saving
    originalAxisConfig = { ...editingAxis };
    
    // Exit edit mode
    editMode = false;
  }

  function confirmRemoveAxis(id: number): void {
    // Only allow removing the last axis
    if (id === axes[axes.length - 1].id) {
      axisToRemove = id;
      showRemoveConfirmation = true;
    }
  }
  
  function removeAxis(): void {
    if (axisToRemove !== null) {
      axes = axes.filter(axis => axis.id !== axisToRemove);
      showRemoveConfirmation = false;
      axisToRemove = null;
    }
  }
  
  function cancelRemove(): void {
    showRemoveConfirmation = false;
    axisToRemove = null;
  }
  
  function resetAxisConfig(): void {
    if (originalAxisConfig && editingAxis) {
      // Create a new object to trigger reactivity
      editingAxis = { ...originalAxisConfig };
    }
  }
</script>

{#if !selectedItemId}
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
              <Button size="sm" variant="outline" on:click={(e) => { e.stopPropagation(); showAxisConfig(axis); }}>Edit</Button>
              {#if index === axes.length - 1}
                <Button size="sm" variant="destructive" on:click={(e) => { e.stopPropagation(); confirmRemoveAxis(axis.id); }}>Remove</Button>
              {/if}
            </div>
          </div>
          <div class="text-sm text-muted-foreground">
            Type: {axis.type}, Units: {axis.units}
          </div>
        </div>
      {/each}
    </div>
    
    <Separator class="my-2" />
    
    <div class="flex justify-end gap-2">
      <Button>Save All</Button>
    </div>
  </div>
{:else if editingAxis}
  <!-- Config View -->
  <div class="grid gap-4 py-4">
    <div class="flex items-center mb-2">
      <Button variant="ghost" size="sm" class="mr-2" on:click={returnToList}>←</Button>
      <h3 class="text-lg font-medium">{editingAxis?.name ? `${editingAxis.name}` : 'New Axis'}</h3>
    </div>
    
    <div class="grid gap-6">
      <!-- Basic Information -->
      <div class="grid grid-cols-2 gap-4">
        <div class="grid gap-2">
          <Label for="axis-name">Name</Label>
          <Input id="axis-name" bind:value={editingAxis.name} placeholder="Enter axis name" disabled={!editMode} />
        </div>
      </div>
        
      <!-- Encoder Settings -->
      <div class="grid grid-cols-2 gap-4">
        <div class="grid gap-2">
          <Label for="encoder-offset">Encoder Offset</Label>
          <Input id="encoder-offset" type="number" bind:value={editingAxis.encoderOffset} disabled={!editMode} />
        </div>
        
        <div class="grid gap-2">
          <Label for="gear-ratio">Gear Ratio</Label>
          <Input id="gear-ratio" type="number" bind:value={editingAxis.gearRatio} disabled={!editMode} />
        </div>
      </div>
      
      <!-- Direction and Network -->
      <div class="grid grid-cols-2 gap-4">
        <div class="grid gap-2">
          <Label for="direction">Direction</Label>
          <select 
            id="direction" 
            class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background" 
            bind:value={editingAxis.direction}
            disabled={!editMode}
          >
            <option value="Normal">Straight</option>
            <option value="Inverted">Reverse</option>
          </select>
        </div>
        
        <div class="grid gap-2">
          <Label for="network-index">Network Index</Label>
          <Input id="network-index" type="number" bind:value={editingAxis.networkIndex} disabled={!editMode} />
        </div>
      </div>
    </div>
    
    <Separator class="my-2" />
    
    <div class="flex justify-end gap-2">
      {#if editMode && formChanged}
        <Button variant="outline" on:click={resetAxisConfig}>Reset</Button>
      {/if}
      <Button on:click={toggleEditMode}>
        {editMode ? 'Save Configuration' : 'Edit'}
      </Button>
    </div>
  </div>
{/if}

<!-- Remove Confirmation Dialog -->
{#if showRemoveConfirmation}
  <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
    <div class="bg-card p-6 rounded-lg shadow-lg max-w-md w-full">
      <h3 class="text-lg font-medium mb-4">Confirm Removal</h3>
      <p class="mb-6">Are you sure you want to remove this axis? This action cannot be undone.</p>
      <div class="flex justify-end gap-2">
        <Button variant="outline" on:click={cancelRemove}>Cancel</Button>
        <Button variant="destructive" on:click={removeAxis}>Remove</Button>
      </div>
    </div>
  </div>
{/if}
