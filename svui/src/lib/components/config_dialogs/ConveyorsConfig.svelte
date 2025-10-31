<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import * as AlertDialog from "$lib/components/ui/alert-dialog";
  import type { Conveyor } from "$lib/types/controller.types";
  import type { ConveyorConfig } from "$lib/stores/controller/conveyor.svelte";

  // Props using Svelte 5 runes
  let { 
    item, 
    editMode = false, 
    onSave, 
    onCancel, 
    onEdit
  } = $props<{
    item: ConveyorConfig;
    editMode?: boolean;
    onSave: (data: ConveyorConfig) => void;
    onCancel: () => void;
    onEdit: () => void;
  }>();
  
  // Local state for editing - using $state for reactivity
  let editingConveyor = $state<ConveyorConfig | null>(null);
  let originalConveyor = $state<ConveyorConfig | null>(null);
  let alertDialogOpen = $state(false);

  // Initialize editing state when item changes
  $effect(() => {
    if (!item) return;
      
  // Create deep copies to avoid reference issues
    try {
      editingConveyor = JSON.parse(JSON.stringify(item));
      originalConveyor = JSON.parse(JSON.stringify(item));
    } catch (error) {
      console.error("Error initializing conveyor config:", error);
    }
  });

  // Check if there are unsaved changes
  const hasChanges = $derived(() => {
    if (!editingConveyor || !originalConveyor) return false;
    
    try {
      return JSON.stringify(editingConveyor) !== JSON.stringify(originalConveyor);
    } catch (error) {
      console.error("Error comparing conveyors:", error);
      return false;
    }
  });

  // Reset to original values
  function resetConveyorConfig(): void {
    if (!originalConveyor) return;
    
    try {
      editingConveyor = JSON.parse(JSON.stringify(originalConveyor));
    } catch (error) {
      console.error("Error resetting conveyor config:", error);
    }
  }

  // Handle save action
  function handleSave(): void {
    if (editingConveyor){
      onSave(editingConveyor);
    }
   } 


  // Handle cancel action
  function handleCancel(): void {
    resetConveyorConfig();
    onCancel();
  }

  // Handle camera indices input with proper typing
  function handleCameraIndicesInput(e: Event & { currentTarget: HTMLInputElement }): void {
    if (!editingConveyor) return;
    const value = e.currentTarget.value;
    const indices = value.split(',').map((v: string) => parseInt(v.trim())).filter((v: number) => !isNaN(v));
    editingConveyor.cam_idx_vec = indices;
  }

</script>

<div class="grid gap-4 py-4">
  <!-- Header with title and dimensions -->
  <div class="flex justify-between items-center">
    <div>
      <h3 class="text-lg font-medium">
        {item?.id || 'Conveyor'}
      </h3>
      <p class="text-sm text-muted-foreground">
        Size: {editingConveyor?.width || 0} × {editingConveyor?.length || 0} mm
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
          onclick={resetConveyorConfig}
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
        <Label>Camera Indices:</Label>
        <Input 
          type="text" 
          value={editingConveyor.cam_idx_vec.join(', ')}
          oninput={handleCameraIndicesInput}
          disabled={!editMode}
        />
      </div>

      <!-- Position -->
      <div class="grid gap-2">
        <Label>Position:</Label>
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