<script lang="ts">
  import { logger } from "$lib/utils/logger";
  import type { Part } from "$lib/types/controller.types";
  import type { PartConfig } from "$lib/stores/controller/part.svelte";
  
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { Badge } from "$lib/components/ui/badge";
  import { Separator } from "$lib/components/ui/separator";
  import * as AlertDialog from "$lib/components/ui/alert-dialog";
  
  // Helper function for deep cloning objects
  function deepClone<T>(obj: T): T {
    return JSON.parse(JSON.stringify(obj));
  }
  
  // Define props using Svelte 5 $props
  let {
    item,
    editMode = false,
    onSave,
    onCancel,
    onEdit
  } = $props<{
    item: PartConfig;
    editMode?: boolean;
    onSave: (item: PartConfig) => void;
    onCancel: () => void;
    onEdit: () => void;
  }>();
  
  // Local state using Svelte 5 $state
  let editingPart = $state<PartConfig | null>(null);
  let originalPart = $state<PartConfig | null>(null);
  let alertDialogOpen = $state(false);
  
  // Initialize edit buffer when item changes
  $effect(() => {
    if (!item) return;
    
    try {
      editingPart = deepClone(item);
      originalPart = deepClone(item);
      logger.debug('Part config loaded:', item.id);
    } catch (error) {
      logger.error('Error initializing part edit buffer:', error);
    }
  });
  
  // Computed values using $derived
  const hasChanges = $derived(() => {
    if (!editingPart || !originalPart) return false;
    
    try {
      return JSON.stringify(editingPart) !== JSON.stringify(originalPart);
    } catch (error) {
      logger.error('Error comparing parts:', error);
      return false;
    }
  });
  
  // Reset to original values
  function resetChanges(): void {
    if (!originalPart) return;
    
    try {
      editingPart = deepClone(originalPart);
    } catch (error) {
      logger.error('Error resetting part config:', error);
    }
  }

  // Handle save action
  function handleSave(): void {
    if (editingPart) {
      try {
        onSave(editingPart);
      } catch (error) {
        logger.error('Error saving part config:', error);
      }
    }
  }

  // Handle cancel action
  function handleCancel(): void {
    try {
      resetChanges();
      onCancel();
    } catch (error) {
      logger.error('Error canceling part edit:', error);
    }
  }
  
  // Handle edit request
  function handleEdit(): void {
    onEdit();
  }

</script>

<div class="grid gap-4 py-4">
  <!-- Header with actions -->
  <div class="flex justify-between items-center">
    <div>
      <h3 class="text-lg font-medium">
        Part Configuration
        {#if item?.id}
          <Badge variant="outline" class="ml-2">{item.id}</Badge>
        {/if}
      </h3>
      <p class="text-sm text-muted-foreground">
        Configure part dimensions, mass, and other properties
      </p>
    </div>
    
    <div class="flex gap-2">
      {#if editMode}
        <Button 
          size="sm" 
          variant={hasChanges() ? "default" : "outline"} 
          disabled={!hasChanges()} 
          onclick={handleSave}
        >
          Save
        </Button>
        <Button size="sm" variant="outline" onclick={handleCancel}>
          Cancel
        </Button>
        {#if hasChanges()}
          <Button size="sm" variant="outline" onclick={resetChanges}>
            Reset
          </Button>
        {/if}
      {:else}
        <Button size="sm" variant="default" onclick={handleEdit}>
          Edit
        </Button>
      {/if}
    </div>
  </div>
  
  <Separator />
  
  {#if editingPart}
    <div class="grid gap-6">
      <!-- Dimensions Section -->
      <div>
        <h4 class="text-sm font-medium mb-3">Dimensions</h4>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <!-- Width -->
          <div class="grid gap-2">
            <Label for="width">Width (mm)</Label>
            <Input 
              id="width"
              type="number" 
              bind:value={editingPart.width}
              disabled={!editMode}
              step="0.1"
            />
          </div>

          <!-- Length -->
          <div class="grid gap-2">
            <Label for="length">Length (mm)</Label>
            <Input 
              id="length"
              type="number" 
              bind:value={editingPart.length}
              disabled={!editMode}
              step="0.1"
            />
          </div>

          <!-- Height -->
          <div class="grid gap-2">
            <Label for="height">Height (mm)</Label>
            <Input 
              id="height"
              type="number" 
              bind:value={editingPart.height}
              disabled={!editMode}
              step="0.1"
            />
          </div>
        </div>
      </div>
      
      <Separator />
      
      <!-- Physical Properties Section -->
      <div>
        <h4 class="text-sm font-medium mb-3">Physical Properties</h4>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <!-- Mass -->
          <div class="grid gap-2">
            <Label for="mass">Mass (kg)</Label>
            <Input 
              id="mass"
              type="number" 
              bind:value={editingPart.mass}
              disabled={!editMode}
              step="0.001"
            />
          </div>

          <!-- Inertia -->
          <div class="grid gap-2">
            <Label for="inertia">Inertia Z (kg·m²)</Label>
            <Input 
              id="inertia"
              type="number" 
              bind:value={editingPart.inertia_zz}
              disabled={!editMode}
              step="0.001"
            />
          </div>
        </div>
      </div>
      
      <Separator />
      
      <!-- Other Properties Section -->
      <div>
        <h4 class="text-sm font-medium mb-3">Other Properties</h4>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <!-- Label Type -->
          <div class="grid gap-2">
            <Label for="label">Label Type</Label>
            <Input 
              id="label"
              type="text" 
              bind:value={editingPart.label}
              disabled={!editMode}
            />
          </div>

          <!-- Max Linear Error -->
          <div class="grid gap-2">
            <Label for="error">Max Linear Error (mm)</Label>
            <Input 
              id="error"
              type="number" 
              bind:value={editingPart.max_linear_error}
              disabled={!editMode}
              step="0.1"
            />
          </div>
        </div>
      </div>
    </div>
  {/if}
</div>
