<script lang="ts">
  import { DEBUG } from '$lib/config/debug';
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { Badge } from "$lib/components/ui/badge";
  import type { AxisConfig } from "$lib/stores/controller/axis.svelte";

  
  // Props using Svelte 5 runes
  let { 
    item, 
    editMode = false, 
    onSave, 
    onCancel, 
    onEdit,
    onBack
  }: {
    item: AxisConfig;
    editMode?: boolean;
    onSave: (data: AxisConfig) => void;
    onCancel: () => void;
    onEdit: () => void;
    onBack: () => void;
  } = $props();
  
  // Local state for editing - using $state for reactivity
  let editingAxis = $state<AxisConfig | null>(null);
  let originalAxis = $state<AxisConfig | null>(null);

  // Initialize editing state when item changes
  // Using $effect for immediate execution when item changes
  $effect(() => {
    if (!item) return;
    if (DEBUG) console.log({...item});
    
    // Create deep copies to avoid reference issues
    try {
      editingAxis = JSON.parse(JSON.stringify(item));
      originalAxis = JSON.parse(JSON.stringify(item));
      
    } catch (error) {
      console.error("Error initializing axis config:", error);
    }
  });

  // Check if there are unsaved changes
  const hasChanges = $derived.by(() => {
    if (!editingAxis || !originalAxis) return false;
    
    try {
      return JSON.stringify(editingAxis) !== JSON.stringify(originalAxis);
    } catch (error) {
      console.error("Error comparing axes:", error);
      return false;
    }
  });

  // Reset to original values
  function resetAxisConfig(): void {
    if (!originalAxis) return;
    
    try {
      editingAxis = JSON.parse(JSON.stringify(originalAxis));
    } catch (error) {
      console.error("Error resetting axis config:", error);
    }
  }

  // Handle save action
  function handleSave(): void {
    if (DEBUG) console.log("Saving axis config:", {...editingAxis});
    if (editingAxis) {
      onSave(editingAxis);
    }
  }

  // Handle cancel action, any changes are reserved first.
  function handleCancel(): void {
    resetAxisConfig();
    onCancel();
  }
</script>

<div class="grid gap-4 py-4">
  {#if editingAxis}
    <div class="grid gap-6">
      <!-- Axis ID -->
      <!-- <div class="grid gap-2">
        <Label>Axis ID:</Label>
        <Input 
          type="text" 
          bind:value={editingAxis.id}
          disabled
        />
        <Badge variant="outline">Axis ID cannot be changed.</Badge>
      </div> -->

      <!-- Name -->
      <!-- <div class="grid gap-2">
        <Label>Name:</Label>
        <Input 
          type="text" 
          bind:value={editingAxis.name}
          disabled={!editMode}
        />
      </div> -->
      
      <!-- Slave Index -->
      <div class="grid gap-2">
        <Label>Slave Index:</Label>
        <Input 
          type="number" 
          bind:value={editingAxis.slv_idx}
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
      
      <!-- Encoder Offset -->
      <div class="grid gap-2">
        <Label>Encoder Offset:</Label>
        <Input 
          type="number" 
          bind:value={editingAxis.enco_offst}
          disabled={!editMode}
        />
      </div>

      <!-- Rated Torque -->
      <div class="grid gap-2">
        <Label>Rated Torque (mN.m):</Label>
        <Input
          type="number"
          bind:value={editingAxis.rated_trq}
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
      
      <!-- Type -->
      <div class="grid gap-2">
        <Label>Type:</Label>
        <div class="flex items-center space-x-2">
          <input 
            type="checkbox" 
            id="linear" 
            bind:checked={editingAxis.linear}
            disabled={!editMode}
          />
          <Label for="linear">Linear Axis</Label>
        </div>
      </div>
      
      <!-- Min/Max Position -->
      <div class="grid grid-cols-2 gap-4">
        <div class="grid gap-2">
          <Label>Minimum Position:</Label>
          <Input 
            type="number" 
            bind:value={editingAxis.min_pos}
            disabled={!editMode}
          />
        </div>
        
        <div class="grid gap-2">
          <Label>Maximum Position:</Label>
          <Input 
            type="number" 
            bind:value={editingAxis.max_pos}
            disabled={!editMode}
          />
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex justify-end gap-2 mt-4">
        {#if editMode}
          <Button onclick={handleSave} disabled={!hasChanges}>Save</Button>
          <Button variant="outline" onclick={handleCancel}>Cancel</Button>
          <Button variant="destructive" onclick={resetAxisConfig}>Reset</Button>
        {:else}
          <Button onclick={onEdit}>Edit</Button>
        {/if}
        <Button variant="outline" onclick={onBack}>Back to list</Button>
      </div>
    </div>
  {/if}
</div>
