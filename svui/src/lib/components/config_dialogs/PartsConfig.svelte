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
  let partToRemove: number | null = null;
  
  // Define interface for part data
  interface PartConfig {
    id: number;
    name: string;
    width: number;
    length: number;
    height: number;
    mass: number;
    inertia_zz: number;
    label: string;
    max_linear_error: number;
  }

  // Initialize parts from controller data
  let parts: PartConfig[] = [];
  $: if (controllerData?.parts) {
    parts = controllerData.parts.map((part: any, index: number) => ({
      id: index,
      name: `Part ${index + 1}`,
      width: part.width,
      length: part.length,
      height: part.height,
      mass: part.mass,
      inertia_zz: part.inertia_zz,
      label: part.label,
      max_linear_error: part.max_linear_error
    }));
  }

  // Get selected part based on ID from parent
  $: selectedPart = selectedItemId !== null ? parts.find(p => p.id === selectedItemId) || null : null;
  
  // Create a working copy for editing
  $: editingPart = selectedPart ? { ...selectedPart } : null;
  
  // Store original values for detecting changes
  let originalPartConfig: PartConfig | null = null;
  
  // Check if form has been modified
  $: formChanged = editingPart && originalPartConfig ? 
                   JSON.stringify(editingPart) !== JSON.stringify(originalPartConfig) : 
                   false;
  
  // Reset partToRemove when alertDialogOpen becomes false
  $: if (alertDialogOpen === false && partToRemove !== null) {
    partToRemove = null;
  }

  // Reset component state when selectedItemId becomes null (dialog closed)
  $: if (selectedItemId === null) {
    resetComponentState();
  }

  // Function to reset component state
  function resetComponentState(): void {
    editMode = false;
    originalPartConfig = null;
    editingPart = null;
  }

  function showPartConfig(part: PartConfig): void {
    dispatch('selectItem', { id: part.id, name: part.name });
    // Store original config for comparison
    originalPartConfig = { ...part };
    // Start in view mode
    editMode = false;
  }
  
  function editPartConfig(part: PartConfig, event: Event): void {
    // Prevent the event from bubbling up to parent elements
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    
    dispatch('selectItem', { id: part.id, name: part.name });
    // Store original config for comparison
    originalPartConfig = { ...part };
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

  function addNewPart(): void {
    const newPart: PartConfig = { 
      id: parts.length,
      name: `Part ${parts.length + 1}`,
      width: 50.0,
      length: 80.0,
      height: 3.0,
      mass: 0.100,
      inertia_zz: 1.0,
      label: "alphabetic",
      max_linear_error: 15.0
    };
    
    // Add temporarily and select it
    parts = [...parts, newPart];
    showPartConfig(newPart);
    // Start in edit mode for new parts
    editMode = true;
  }

  function toggleEditMode(): void {
    if (editMode && formChanged) {
      // Save configuration if in edit mode with changes
      savePartConfig();
    } else {
      // Toggle edit mode
      editMode = !editMode;
    }
  }

  function savePartConfig(): void {
    if (!editingPart) return;
    
    const index = parts.findIndex(p => p.id === editingPart.id);
    
    if (index >= 0) {
      // Update existing part
      parts[index] = { ...editingPart };
      
      // Update controller store
      controller.update(current => {
        const newParts = [...current.parts];
        newParts[index] = {
          id: editingPart.id,
          width: editingPart.width,
          length: editingPart.length,
          height: editingPart.height,
          mass: editingPart.mass,
          inertia_zz: editingPart.inertia_zz,
          label: editingPart.label,
          max_linear_error: editingPart.max_linear_error
        };
        return { ...current, parts: newParts };
      });
    }
    
    // Update original values after saving
    originalPartConfig = { ...editingPart };
    
    // Exit edit mode
    editMode = false;
  }

  function confirmRemovePart(id: number, event: Event): void {
    // Prevent the event from bubbling up to parent elements
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    
    partToRemove = id;
    alertDialogOpen = true;
  }
  
  function removePart(): void {
    if (partToRemove !== null) {
      // Filter out the part to remove
      parts = parts.filter(part => part.id !== partToRemove);
      
      // Update controller store
      controller.update(current => ({
        ...current,
        parts: current.parts.filter((_, index) => index !== partToRemove)
      }));
      
      // Close the dialog and reset state
      alertDialogOpen = false;
      partToRemove = null;
      
      // Return to list view
      dispatch('returnToList');
    }
  }
  
  function handleAlertDialogChange(open: boolean): void {
    alertDialogOpen = open;
    // If dialog is closed without removing, reset the partToRemove
    if (!open && partToRemove !== null) {
      partToRemove = null;
    }
  }
  
  function resetPartConfig(): void {
    if (originalPartConfig && editingPart) {
      // Create a new object to trigger reactivity
      editingPart = { ...originalPartConfig };
    }
  }
</script>

{#if selectedItemId === null}
  <!-- List View -->
  <div class="grid gap-4 py-4">
    <div class="grid gap-2">
      <div class="flex justify-between items-center">
        <h3 class="text-lg font-medium">Configured Parts</h3>
        <Button size="sm" variant="outline" on:click={addNewPart}>Add Part</Button>
      </div>
      
      {#each parts as part}
        <div 
          class="border rounded-md p-3 grid gap-2 cursor-pointer hover:bg-muted/50" 
          on:click={() => showPartConfig(part)}
          on:keydown={(e) => { if (e.key === 'Enter' || e.key === ' ') showPartConfig(part); }}
          tabindex="0"
          role="button"
          aria-label="Configure {part.name}"
        >
          <div class="flex justify-between items-center">
            <h4 class="font-medium">{part.name}</h4>
            <div class="flex gap-2">
              <Button size="sm" variant="outline" on:click={(e) => { 
                e.stopPropagation(); 
                e.preventDefault();
                editPartConfig(part, e); 
                return false;
              }}>Edit</Button>
              <Button 
                size="sm" 
                variant="destructive" 
                on:click={(e) => { 
                  e.stopPropagation(); 
                  e.preventDefault();
                  confirmRemovePart(part.id, e);
                  return false;
                }}
              >
                Remove
              </Button>
            </div>
          </div>
          <div class="text-sm text-muted-foreground line-clamp-2">
            <span>
              Size: {part.width} × {part.length} × {part.height} mm • 
              Mass: {part.mass} kg • 
              Label: {part.label} • 
              Max Error: {part.max_linear_error} mm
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
          <Button size="sm" variant="outline" on:click={resetPartConfig}>Reset</Button>
        {/if}
      </div>
    </div>

    {#if editingPart}
      <div class="grid gap-6">
        <!-- Width -->
        <div class="grid gap-2">
          <Label>Width (mm):</Label>
          <Input 
            type="number" 
            bind:value={editingPart.width}
            disabled={!editMode}
          />
        </div>

        <!-- Length -->
        <div class="grid gap-2">
          <Label>Length (mm):</Label>
          <Input 
            type="number" 
            bind:value={editingPart.length}
            disabled={!editMode}
          />
        </div>

        <!-- Height -->
        <div class="grid gap-2">
          <Label>Height (mm):</Label>
          <Input 
            type="number" 
            bind:value={editingPart.height}
            disabled={!editMode}
          />
        </div>

        <!-- Mass -->
        <div class="grid gap-2">
          <Label>Mass (kg):</Label>
          <Input 
            type="number" 
            bind:value={editingPart.mass}
            disabled={!editMode}
          />
        </div>

        <!-- Inertia -->
        <div class="grid gap-2">
          <Label>Inertia Z (kg·m²):</Label>
          <Input 
            type="number" 
            bind:value={editingPart.inertia_zz}
            disabled={!editMode}
          />
        </div>

        <!-- Label Type -->
        <div class="grid gap-2">
          <Label>Label Type:</Label>
          <Input 
            type="text" 
            bind:value={editingPart.label}
            disabled={!editMode}
          />
        </div>

        <!-- Max Linear Error -->
        <div class="grid gap-2">
          <Label>Max Linear Error (mm):</Label>
          <Input 
            type="number" 
            bind:value={editingPart.max_linear_error}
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
          Remove Part
        </AlertDialog.Title>
        <AlertDialog.Description class="text-muted-foreground mt-2">
          Are you sure you want to remove this part? This action cannot be undone.
        </AlertDialog.Description>
      </AlertDialog.Header>
      <AlertDialog.Footer class="mt-4 flex justify-end gap-3">
        <AlertDialog.Cancel asChild>
          <Button size="sm" variant="outline">Cancel</Button>
        </AlertDialog.Cancel>
        <AlertDialog.Action asChild>
          <Button size="sm" variant="destructive" on:click={removePart}>Remove</Button>
        </AlertDialog.Action>
      </AlertDialog.Footer>
    </AlertDialog.Content>
  </AlertDialog.Portal>
</AlertDialog.Root>
