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
    selectItem: { id: number; name: string };
    returnToList: void;
  }>();
  
  // Optional prop to receive selected item ID from parent
  export let selectedItemId: number | null = null;
  
  // Get controller data from the store
  let controllerData: any;
  const unsubscribe = controller.subscribe(value => {
    controllerData = value;
  });
  
  // Cleanup subscription when component is destroyed
  import { onDestroy } from 'svelte';
  onDestroy(unsubscribe);
  
  // Edit mode state
  let editMode = false;
  
  // Confirmation dialog state
  let alertDialogOpen = false;
  let conveyorToRemove: number | null = null;
  
  // Define interface for conveyor data
  interface ConveyorConfig {
    id: number;
    name: string;
    width: number;
    length: number;
    cam_idx_vec: number[];
    pos: [number, number, number, number, number, number];
    descend_dist: number;
    end_eff_delay: number;
  }

  // Initialize conveyors from controller data
  let conveyors: ConveyorConfig[] = [];
  $: if (controllerData?.conveyors) {
    conveyors = controllerData.conveyors.map((conveyor: any, index: number) => ({
      id: index,
      name: `Conveyor ${index + 1}`,
      width: conveyor.width,
      length: conveyor.length,
      cam_idx_vec: conveyor.cam_idx_vec,
      pos: conveyor.pos,
      descend_dist: conveyor.descend_dist,
      end_eff_delay: conveyor.end_eff_delay
    }));
  }

  // Get selected conveyor based on ID from parent
  $: selectedConveyor = selectedItemId !== null ? conveyors.find(c => c.id === selectedItemId) || null : null;
  
  // Create a working copy for editing
  $: editingConveyor = selectedConveyor ? { ...selectedConveyor } : null;
  
  // Store original values for detecting changes
  let originalConveyorConfig: ConveyorConfig | null = null;
  
  // Check if form has been modified
  $: formChanged = editingConveyor && originalConveyorConfig ? 
                   JSON.stringify(editingConveyor) !== JSON.stringify(originalConveyorConfig) : 
                   false;
  
  // Reset conveyorToRemove when alertDialogOpen becomes false
  $: if (alertDialogOpen === false && conveyorToRemove !== null) {
    conveyorToRemove = null;
  }

  // Reset component state when selectedItemId becomes null (dialog closed)
  $: if (selectedItemId === null) {
    resetComponentState();
  }

  // Function to reset component state
  function resetComponentState(): void {
    editMode = false;
    originalConveyorConfig = null;
    editingConveyor = null;
  }

  function showConveyorConfig(conveyor: ConveyorConfig): void {
    dispatch('selectItem', { id: conveyor.id, name: conveyor.name });
    // Store original config for comparison
    originalConveyorConfig = { ...conveyor };
    // Start in view mode
    editMode = false;
  }
  
  function editConveyorConfig(conveyor: ConveyorConfig, event: Event): void {
    // Prevent the event from bubbling up to parent elements
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    
    dispatch('selectItem', { id: conveyor.id, name: conveyor.name });
    // Store original config for comparison
    originalConveyorConfig = { ...conveyor };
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

  function addNewConveyor(): void {
    const newConveyor: ConveyorConfig = { 
      id: conveyors.length,
      name: `Conveyor ${conveyors.length + 1}`,
      width: 300.0,
      length: 1000.0,
      cam_idx_vec: [0],
      pos: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
      descend_dist: 30.0,
      end_eff_delay: 0.1
    };
    
    // Add temporarily and select it
    conveyors = [...conveyors, newConveyor];
    showConveyorConfig(newConveyor);
    // Start in edit mode for new conveyors
    editMode = true;
  }

  function toggleEditMode(): void {
    if (editMode && formChanged) {
      // Save configuration if in edit mode with changes
      saveConveyorConfig();
    } else {
      // Toggle edit mode
      editMode = !editMode;
    }
  }

  function saveConveyorConfig(): void {
    if (!editingConveyor) return;
    
    const index = conveyors.findIndex(c => c.id === editingConveyor.id);
    
    if (index >= 0) {
      // Update existing conveyor
      conveyors[index] = { ...editingConveyor };
      
      // Update controller store
      controller.update(current => {
        const newConveyors = [...current.conveyors];
        newConveyors[index] = {
          id: editingConveyor.id,
          width: editingConveyor.width,
          length: editingConveyor.length,
          cam_idx_vec: editingConveyor.cam_idx_vec,
          pos: editingConveyor.pos,
          descend_dist: editingConveyor.descend_dist,
          end_eff_delay: editingConveyor.end_eff_delay
        };
        return { ...current, conveyors: newConveyors };
      });
    }
    
    // Update original values after saving
    originalConveyorConfig = { ...editingConveyor };
    
    // Exit edit mode
    editMode = false;
  }

  function confirmRemoveConveyor(id: number, event: Event): void {
    // Prevent the event from bubbling up to parent elements
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    
    conveyorToRemove = id;
    alertDialogOpen = true;
  }
  
  function removeConveyor(): void {
    if (conveyorToRemove !== null) {
      // Filter out the conveyor to remove
      conveyors = conveyors.filter(conveyor => conveyor.id !== conveyorToRemove);
      
      // Update controller store
      controller.update(current => ({
        ...current,
        conveyors: current.conveyors.filter((_, index) => index !== conveyorToRemove)
      }));
      
      // Close the dialog and reset state
      alertDialogOpen = false;
      conveyorToRemove = null;
      
      // Return to list view
      dispatch('returnToList');
    }
  }
  
  function handleAlertDialogChange(open: boolean): void {
    alertDialogOpen = open;
    // If dialog is closed without removing, reset the conveyorToRemove
    if (!open && conveyorToRemove !== null) {
      conveyorToRemove = null;
    }
  }
  
  function resetConveyorConfig(): void {
    if (originalConveyorConfig && editingConveyor) {
      // Create a new object to trigger reactivity
      editingConveyor = { ...originalConveyorConfig };
    }
  }
</script>

{#if selectedItemId === null}
  <!-- List View -->
  <div class="grid gap-4 py-4">
    <div class="grid gap-2">
      <div class="flex justify-between items-center">
        <h3 class="text-lg font-medium">Configured Conveyors</h3>
        <Button size="sm" variant="outline" on:click={addNewConveyor}>Add Conveyor</Button>
      </div>
      
      {#each conveyors as conveyor}
        <div 
          class="border rounded-md p-3 grid gap-2 cursor-pointer hover:bg-muted/50" 
          on:click={() => showConveyorConfig(conveyor)}
          on:keydown={(e) => { if (e.key === 'Enter' || e.key === ' ') showConveyorConfig(conveyor); }}
          tabindex="0"
          role="button"
          aria-label="Configure {conveyor.name}"
        >
          <div class="flex justify-between items-center">
            <h4 class="font-medium">{conveyor.name}</h4>
            <div class="flex gap-2">
              <Button size="sm" variant="outline" on:click={(e) => { 
                e.stopPropagation(); 
                e.preventDefault();
                editConveyorConfig(conveyor, e); 
                return false;
              }}>Edit</Button>
              <Button 
                size="sm" 
                variant="destructive" 
                on:click={(e) => { 
                  e.stopPropagation(); 
                  e.preventDefault();
                  confirmRemoveConveyor(conveyor.id, e);
                  return false;
                }}
              >
                Remove
              </Button>
            </div>
          </div>
          <div class="text-sm text-muted-foreground line-clamp-2">
            <span>
              Size: {conveyor.width} × {conveyor.length} mm • 
              Camera(s): [{conveyor.cam_idx_vec.join(', ')}] • 
              Position: [{conveyor.pos.slice(0, 3).map(v => v.toFixed(1)).join(', ')}]
            </span>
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
          <Button size="sm" variant="outline" on:click={resetConveyorConfig}>Reset</Button>
        {/if}
      </div>
    </div>

    {#if editingConveyor}
      <div class="grid gap-6">
        <!-- Width -->
        <div class="grid gap-2">
          <Label>Width (mm):</Label>
          <Input 
            type="number" 
            bind:value={editingConveyor.width}
            disabled={!editMode}
          />
        </div>

        <!-- Length -->
        <div class="grid gap-2">
          <Label>Length (mm):</Label>
          <Input 
            type="number" 
            bind:value={editingConveyor.length}
            disabled={!editMode}
          />
        </div>

        <!-- Camera Indices -->
        <div class="grid gap-2">
          <Label>Camera Indices (comma-separated):</Label>
          <Input 
            type="text" 
            value={editingConveyor.cam_idx_vec.join(', ')}
            on:input={(e) => {
              if (!editingConveyor) return;
              // Parse comma-separated values
              const value = e.currentTarget.value;
              const indices = value.split(',').map(v => parseInt(v.trim())).filter(v => !isNaN(v));
              editingConveyor.cam_idx_vec = indices;
            }}
            disabled={!editMode}
          />
        </div>

        <!-- Position -->
        <div class="grid gap-2">
          <Label>Position [x, y, z, rx, ry, rz]:</Label>
          <div class="grid grid-cols-3 gap-2">
            {#each editingConveyor.pos as value, i}
              <div class="grid gap-1">
                <Label class="text-xs">{['X', 'Y', 'Z', 'RX', 'RY', 'RZ'][i]}:</Label>
                <Input 
                  type="number" 
                  bind:value={editingConveyor.pos[i]}
                  disabled={!editMode}
                />
              </div>
            {/each}
          </div>
        </div>

        <!-- Descend Distance -->
        <div class="grid gap-2">
          <Label>Descend Distance (mm):</Label>
          <Input 
            type="number" 
            bind:value={editingConveyor.descend_dist}
            disabled={!editMode}
          />
        </div>

        <!-- End Effector Delay -->
        <div class="grid gap-2">
          <Label>End Effector Delay (s):</Label>
          <Input 
            type="number" 
            bind:value={editingConveyor.end_eff_delay}
            disabled={!editMode}
          />
        </div>
      </div>
    {/if}
  </div>
{/if}

<!-- Remove Confirmation Dialog -->
<AlertDialog.Root bind:open={alertDialogOpen} onOpenChange={handleAlertDialogChange}>
  <AlertDialog.Portal>
    <AlertDialog.Overlay class="fixed inset-0 bg-black/50" />
    <AlertDialog.Content class="fixed left-[50%] top-[50%] max-h-[85vh] w-[90vw] max-w-[500px] translate-x-[-50%] translate-y-[-50%] rounded-[6px] bg-white p-[25px] shadow-[hsl(206_22%_7%_/_35%)_0px_10px_38px_-10px,_hsl(206_22%_7%_/_20%)_0px_10px_20px_-15px] focus:outline-none">
      <AlertDialog.Header>
        <AlertDialog.Title class="text-lg font-semibold">
          Remove Conveyor
        </AlertDialog.Title>
        <AlertDialog.Description class="text-muted-foreground mt-2">
          Are you sure you want to remove this conveyor? This action cannot be undone.
        </AlertDialog.Description>
      </AlertDialog.Header>
      <AlertDialog.Footer class="mt-4 flex justify-end gap-3">
        <AlertDialog.Cancel asChild>
          <Button size="sm" variant="outline">Cancel</Button>
        </AlertDialog.Cancel>
        <AlertDialog.Action asChild>
          <Button size="sm" variant="destructive" on:click={removeConveyor}>Remove</Button>
        </AlertDialog.Action>
      </AlertDialog.Footer>
    </AlertDialog.Content>
  </AlertDialog.Portal>
</AlertDialog.Root>
