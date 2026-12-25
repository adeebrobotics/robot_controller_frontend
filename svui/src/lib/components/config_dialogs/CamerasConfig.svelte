<script lang="ts">
  import { DEBUG } from '$lib/config/debug';
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { Badge } from "$lib/components/ui/badge";
  import type { Camera } from "$lib/types/config.types";
  import { isCameraIdDuplicate } from "$lib/stores/controller/camera.svelte";
  import { validateCameraId } from "$lib/utils/id-generator";

  // Props using Svelte 5 runes
  let { 
    item, 
    editMode = false, 
    onSave, 
    onCancel, 
    onEdit,
    onBack
  }: {
    item: Camera;
    editMode?: boolean;
    onSave: (data: Camera) => void;
    onCancel: () => void;
    onEdit: () => void;
    onBack: () => void;
  } = $props();
  
  // Local state for editing - using $state for reactivity
  let editingCamera = $state<Camera | null>(null);
  let originalCamera = $state<Camera | null>(null);
  let idError = $state<string>('');

  // Initialize editing state when item changes
  // Using $effect for immediate execution when item changes
  $effect(() => {
    if (!item) return;
    if (DEBUG) console.log({...item});
    
    // Create deep copies to avoid reference issues
    try {
      editingCamera = JSON.parse(JSON.stringify(item));
      originalCamera = JSON.parse(JSON.stringify(item));
      idError = '';
      
    } catch (error) {
      console.error("Error initializing camera config:", error);
    }
  });

  // Validate camera ID
  function validateId(id: string): void {
    idError = '';
    
    if (!validateCameraId(id)) {
      idError = 'Invalid ID format. Use alphanumeric characters and hyphens only.';
      return;
    }
    
    // Check for duplicates only if ID changed from original
    if (originalCamera && id !== originalCamera.id && isCameraIdDuplicate(id)) {
      idError = 'Warning: A camera with this ID already exists.';
    }
  }

  // Handle ID change
  function handleIdChange(e: Event & { currentTarget: HTMLInputElement }): void {
    if (editingCamera) {
      editingCamera.id = e.currentTarget.value;
      validateId(editingCamera.id);
    }
  }

  // Check if there are unsaved changes
  const hasChanges = $derived.by(() => {
    if (!editingCamera || !originalCamera) return false;
    
    try {
      return JSON.stringify(editingCamera) !== JSON.stringify(originalCamera);
    } catch (error) {
      console.error("Error comparing cameras:", error);
      return false;
    }
  });
  
  // Check if save button should be disabled
  const canSave = $derived.by(() => {
    return hasChanges && !idError;
  });

  // Reset to original values
  function resetCameraConfig(): void {
    if (!originalCamera) return;
    
    try {
      editingCamera = JSON.parse(JSON.stringify(originalCamera));
    } catch (error) {
      console.error("Error resetting camera config:", error);
    }
  }

  // Handle save action
  function handleSave(): void {
    if (DEBUG) console.log("Saving camera config:", {...editingCamera});
    if (editingCamera) {
      onSave(editingCamera);
    }
  }

  // Handle cancel action, any changes are reserved first.
  function handleCancel(): void {
    resetCameraConfig();
    onCancel();
  }

</script>

<div class="grid gap-4 py-4">
  {#if editingCamera}
    <div class="grid gap-6">
      <!-- Camera ID -->
      <div class="grid gap-2">
        <Label>Camera ID:</Label>
        <Input 
          type="text" 
          value={editingCamera.id}
          oninput={handleIdChange}
          disabled={!editMode}
        />
        {#if editMode}
          <Badge variant="outline" class="text-xs">
            Alphanumeric hash or custom format (e.g., vendor-serial)
          </Badge>
        {/if}
        {#if idError}
          <Badge variant={idError.startsWith('Warning') ? 'secondary' : 'destructive'} class="text-xs">
            {idError}
          </Badge>
        {/if}
      </div>

      <!-- Exposure Time -->
      <div class="grid gap-2">
        <Label>Exposure Time (μs):</Label>
        <Input 
          type="number" 
          bind:value={editingCamera.exposure_time}
          disabled={!editMode}
        />
      </div>

      <!-- Pixel Size -->
      <div class="grid gap-2">
        <Label>Pixel Size (μm):</Label>
        <Input 
          type="number" 
          bind:value={editingCamera.pixel_size}
          disabled={!editMode}
        />
      </div>

      <!-- Focal Length -->
      <div class="grid gap-2">
        <Label>Focal Length (mm):</Label>
        <Input 
          type="number" 
          bind:value={editingCamera.focal_length}
          disabled={!editMode}
        />
      </div>

      <!-- Position -->
      <div class="grid gap-2">
        <Label>Position [x, y, z, rx, ry, rz]:</Label>
        <div class="grid grid-cols-3 gap-2">
          {#each editingCamera.pos as value, i}
            <div class="grid gap-1">
              <Label class="text-xs">{['X', 'Y', 'Z', 'RX', 'RY', 'RZ'][i]}:</Label>
              <Input 
                type="number" 
                bind:value={editingCamera.pos[i]}
                disabled={!editMode}
              />
            </div>
          {/each}
        </div>
      </div>

      <!-- Fixed Image Path -->
      <div class="grid gap-2">
        <Label>Test Image Path:</Label>
        <Input 
          type="text" 
          bind:value={editingCamera.fixed_image_path}
          disabled={!editMode}
        />
      </div>

      <!-- Action Buttons -->
      <div class="sticky bottom-0 z-20 -mx-1 mt-4 flex justify-end gap-2 border-t bg-background/95 px-1 py-2 backdrop-blur">
        {#if editMode}
        <Button onclick={handleSave} disabled={!canSave}>Save</Button>
         <Button variant="outline" onclick={handleCancel}>Cancel</Button>
          <Button variant="destructive" onclick={resetCameraConfig}>Reset</Button>
        {:else}
          <Button onclick={onEdit}>Edit</Button>
        {/if}
        <Button variant="outline" onclick={onBack}>← Back to list</Button>
      </div>
    </div>
  {/if}
</div>
