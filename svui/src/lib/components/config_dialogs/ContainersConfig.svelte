<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import * as AlertDialog from "$lib/components/ui/alert-dialog";
  import type { Container } from "$lib/types/controller.types";
  import type { ContainerConfig } from "$lib/stores/controller/container.svelte";

  // Props using Svelte 5 runes
  let { 
    item, 
    editMode = false, 
    onSave, 
    onCancel, 
    onEdit
  } = $props<{
    item: ContainerConfig;
    editMode?: boolean;
    onSave: (data: ContainerConfig) => void;
    onCancel: () => void;
    onEdit: () => void;
  }>();
  
  // Local state for editing - using $state for reactivity
  let editingContainer = $state<ContainerConfig | null>(null);
  let originalContainer = $state<ContainerConfig | null>(null);
  let alertDialogOpen = $state(false);

  // Initialize editing state when item changes
  $effect(() => {
    if (!item) return;

  // Create deep copies to avoid reference issues
    try {
      editingContainer = JSON.parse(JSON.stringify(item));
      originalContainer = JSON.parse(JSON.stringify(item));
    } catch (error) {
      console.error("Error initializing container config:", error);
    }
  });

  // Check if there are unsaved changes
  const hasChanges = $derived(() => {
    if (!editingContainer || !originalContainer) return false;
    
    try {
      return JSON.stringify(editingContainer) !== JSON.stringify(originalContainer);
    } catch (error) {
      console.error("Error comparing containers:", error);
      return false;
    }
  });

  // Reset to original values
  function resetContainerConfig(): void {
    if (!originalContainer) return;
    
    try {
      editingContainer = JSON.parse(JSON.stringify(originalContainer));
    } catch (error) {
      console.error("Error resetting container config:", error);
    }
  }

  // Handle save action
  function handleSave(): void {
    if (editingContainer){
      onSave(editingContainer);
    }
  }


  // Handle cancel action
  function handleCancel(): void {
    resetContainerConfig();
    onCancel();
  }

  // Handle camera indices input with proper typing
  function handleCameraIndicesInput(e: Event & { currentTarget: HTMLInputElement }): void {
    if (!editingContainer) return;
    const value = e.currentTarget.value;
    const indices = value.split(',').map(v => parseInt(v.trim())).filter(v => !isNaN(v));
    editingContainer.cam_idx_vec = indices;
  }

</script>

<div class="grid gap-4 py-4">
  <!-- Header with title and dimensions -->
  <div class="flex justify-between items-center">
    <div>
      <h3 class="text-lg font-medium">
        {item?.id || 'Container'}
      </h3>
      <p class="text-sm text-muted-foreground">
        Size: {editingContainer?.width || 0} × {editingContainer?.length || 0} × {editingContainer?.height || 0} mm
      </p>
    </div>

    <!-- Action buttons -->
    <div class="flex gap-2">
      {#if editMode}
       <!-- Save/Cancel/Reset buttons in edit mode -->
        <Button 
         size="sm"
         variant="default"
         disabled={!hasChanges}
         onclick={handleSave}
        >
         Save
        </Button>
        <Button 
         size="sm"
         variant="outline"
         onclick={handleCancel}
        >
          Cancel 
        </Button>
        <Button 
          size="sm"
          variant="outline"
          onclick={resetContainerConfig}
         >
          Reset
        </Button>
      {:else}
         <!-- Edit buttons in view mode -->
         <Button 
          size="sm"
          variant="outline"
          onclick={onEdit}
        >
          Edit
        </Button>
      {/if}
    </div>
  </div>

  {#if editingContainer}
    <div class="grid gap-6">
      <!-- Width -->
      <div class="grid gap-2">
        <Label>Width (mm):</Label>
        <Input
          type="number"
          bind:value={editingContainer.width}
          disabled={!editMode} 
        />
      </div>

      <!-- Length -->
      <div class="grid gap-2">
        <Label>Length (mm):</Label>
        <Input
         type="number"
          bind:value={editingContainer.length}
          disabled={!editMode} 
        />
      </div>

      <!-- Height -->
      <div class="grid gap-2">
        <Label>Height (mm):</Label>
        <Input 
         type="number"
         bind:value={editingContainer.height}
         disabled={!editMode} 
       />
     </div>

      <!-- Width Space -->
      <div class="grid gap-2">
        <Label>Width Space (mm):</Label>
        <Input
         type="number"
         bind:value={editingContainer.width_space}
         disabled={!editMode}
       />
      </div>

      <!-- Length Space -->
      <div class="grid gap-2">
        <Label>Length Space (mm):</Label>
        <Input
         type="number"
         bind:value={editingContainer.length_space}
         disabled={!editMode}
       />
      </div>

      <!-- Camera Indices -->
      <div class="grid gap-2">
        <Label>Camera Indices:</Label>
        <Input
         type="text"
         value={editingContainer.cam_idx_vec.join(', ')}
         oninput={handleCameraIndicesInput}
         disabled={!editMode} 
        />
      </div>

      <!-- Position -->
      <div class="grid gap-2">
        <Label>Position:</Label>
        <div class="grid grid-cols-3 gap-2">
          {#each editingContainer.pos as value, i}
            <div class="grid gap-1">
              <Label
              class="text-xs">{['X','Y','Z','RX','RY','RZ'][i]}:</Label>
              <Input
                type="number"
                bind:value={editingContainer.pos[i]}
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
          bind:value={editingContainer.descend_dist}
          disabled={!editMode} />
      </div>
    </div>
  {/if}
</div>