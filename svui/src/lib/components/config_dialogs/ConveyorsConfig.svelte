<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import * as AlertDialog from "$lib/components/ui/alert-dialog";
  import type { Conveyor } from "$lib/types/config.types";

  // Props using Svelte 5 runes
  let {
    item,
    editMode = false,
    onSave, 
    onCancel, 
    onEdit,
    onBack
  }: {
    item: Conveyor;
    editMode?: boolean;
    onSave: (data: Conveyor) => void;
    onCancel: () => void;
    onEdit: () => void;
    onBack: () => void;
  } = $props();
  
  // Local state for editing - using $state for reactivity
  let editingConveyor = $state<Conveyor | null>(null);
  let originalConveyor = $state<Conveyor | null>(null);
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
  const hasChanges = $derived.by(() => {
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
    </div>
  {/if}
   <!-- Header with title and dimensions -->
  <div class="sticky bottom-0 z-20 -mx-1 flex justify-between items-center border-t bg-background/95 px-1 py-2 backdrop-blur">
    <div>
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
          variant="destructive"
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
      <Button size="sm" variant="outline" onclick={onBack}>Back to list</Button>
    </div>
  </div>
</div>
