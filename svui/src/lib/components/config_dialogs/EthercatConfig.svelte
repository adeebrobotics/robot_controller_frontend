<script lang="ts">
  // import { validateEthercatConfig, updateEthercatConfig } from '$lib/stores/controller/ethercat.svelte';
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { Switch } from "$lib/components/ui/switch";
  import { logger } from "$lib/utils/logger";
  import type { Ethercat } from "$lib/types/controller.types";
  import { ethercat } from "$lib/stores/controller/ethercat.svelte";

  // Props definition
  let {
    item,
    editMode = false,
    onSave,
    onCancel,
    onEdit
  } = $props<{
    item: Ethercat;
    editMode?: boolean;
    onSave: (data: Ethercat) => void;
    onCancel: () => void;
    onEdit: () => void;
  }>();
  
  // Local state for editing - using $state for reactivity
  let editingEthercat = $state<Ethercat | null>(null);
  let originalEthercat = $state<Ethercat | null>(null);
  let validationErrors = $state<Record<string, string>>({});
  let lastItemJson = $state<string>('');

  // Initialize editing state when component mounts
  $effect(() => {
     if (!item) return;
    const currentItemJson = JSON.stringify(item);
    
    // Only initialize if item has actually changed
    if (currentItemJson === lastItemJson) {
      return;
    }
    lastItemJson = currentItemJson;

    // Create deep copies to avoid reference issues
    try {
      editingEthercat = JSON.parse(currentItemJson);
      originalEthercat = JSON.parse(currentItemJson);

       if (editingEthercat) {
        editingEthercat.dc_sync_mode ??= "MasterShift";
        editingEthercat.end_eff ??= "Suction";
      }

    console.log('Initialized from item change:', {
      editingEthercat,
      originalEthercat
    });
    } catch (error) {
       console.error("Error initializing ethercat config:", error);
    }
  });



  // Check if there are unsaved changes
  const hasChanges = $derived(
    editingEthercat !== null &&
    originalEthercat !== null &&
    JSON.stringify(editingEthercat) !== JSON.stringify(originalEthercat)
  );


  // Reset to original values
  function resetEthercatConfig(): void {
    if (!originalEthercat) return;
    
    try {
      editingEthercat = JSON.parse(JSON.stringify(originalEthercat));
      console.log('Reset to original ethercat config');
    } catch (error) {
      console.error("Error resetting ethercat config:", error);
    }
  }

  // Handle save action
  function handleSave() {
   if (!editingEthercat) {
    console.error('No ethercat config to save');
    return;
  }

  // 1. Local field validation (updates validationErrors for the UI red text)
  const formValid = validateFormFields(editingEthercat);
   if (!formValid) return;

  // 2. Save via store object
  const updated = ethercat.updateEthercatConfig(editingEthercat);
  console.log('Updated in-memory:', updated);

  if (updated) {
    console.log('In-memory config updated! Click "Save Config" to write to YAML.');
    editMode = false;
  }
}

  // Handle cancel action
  function handleCancel(): void {
    resetEthercatConfig();
    onCancel();
  }


  // Basic validation - can be expanded
  function validateFormFields(config: Ethercat): boolean {
  if (!config) return false;
  
  validationErrors = {};
  let hasErrors = false;
  
  if (config.cycle_time !== undefined && (config.cycle_time <= 0 || isNaN(config.cycle_time))) {
    validationErrors.cycle_time = "Cycle time must be a positive number";
    hasErrors = true;
  }
  
  if (config.shift_time !== undefined && (config.shift_time < 0 || isNaN(config.shift_time))) {
    validationErrors.shift_time = "Shift time must be a non-negative number";
    hasErrors = true;
  }
  
  if (config.rx_frame_timeout !== undefined && (config.rx_frame_timeout <= 0 || isNaN(config.rx_frame_timeout))) {
    validationErrors.rx_frame_timeout = "RX frame timeout must be a positive number";
    hasErrors = true;
  }
  
  return !hasErrors;
}
</script>

<div class="grid gap-4 py-4">
  
  {#if editingEthercat}
    <div class="grid gap-4">
      <!-- ESI File Path -->
      <div class="grid gap-2">
        <Label>ESI File Path:</Label>
        <Input 
          type="text" 
          bind:value={editingEthercat.esi_file_path}
          disabled={!editMode}
        />
        {#if validationErrors.esi_file_path}
          <p class="text-destructive text-sm">{validationErrors.esi_file_path}</p>
        {/if}
      </div>

      <!-- Prioritize ESI Config -->
      <div class="flex items-center gap-2">
        <Switch 
          bind:checked={editingEthercat.prioritize_esi_config}
          disabled={!editMode}
        />
        <Label>Prioritize ESI Configuration</Label>
        {#if validationErrors.prioritize_esi_config}
          <p class="text-destructive text-sm">{validationErrors.prioritize_esi_config}</p>
        {/if}
      </div>

      <!-- DC Sync Mode -->
      <div class="grid gap-2">
        <Label>DC Sync Mode:</Label>
        <select
          bind:value={editingEthercat.dc_sync_mode}
          disabled={!editMode}
          class="border rounded px-3 py-2"
        >
          <option value="MasterShift">MasterShift</option>
          <option value="SlaveShift">SlaveShift</option>
        </select>

        {#if validationErrors.dc_sync_mode}
          <p class="text-destructive text-sm">
            {validationErrors.dc_sync_mode}
          </p>
        {/if}
      </div>

      <!-- End Effector Type -->
      <div class="grid gap-2">
        <Label>End Effector Type:</Label>
        <select
          bind:value={editingEthercat.end_eff}
          disabled={!editMode}
          class="border rounded px-3 py-2"
        >
          <option value="Suction">Suction</option>
          <option value="Gripper">Gripper</option>
        </select>

        {#if validationErrors.end_eff}
          <p class="text-destructive text-sm">
            {validationErrors.end_eff}
          </p>
        {/if}
      </div>

      <!-- Cycle Time -->
      <div class="grid gap-2">
        <Label>Cycle Time (ns):</Label>
        <Input 
          type="number" 
          bind:value={editingEthercat.cycle_time}
          disabled={!editMode}
        />
        {#if validationErrors.cycle_time}
          <p class="text-destructive text-sm">{validationErrors.cycle_time}</p>
        {/if}
      </div>

      <!-- Shift Time -->
      <div class="grid gap-2">
        <Label>Shift Time (ns):</Label>
        <Input 
          type="number" 
          bind:value={editingEthercat.shift_time}
          disabled={!editMode}
        />
        {#if validationErrors.shift_time}
          <p class="text-destructive text-sm">{validationErrors.shift_time}</p>
        {/if}
      </div>

      <!-- RX Frame Timeout -->
      <div class="grid gap-2">
        <Label>RX Frame Timeout (ns):</Label>
        <Input 
          type="number" 
          bind:value={editingEthercat.rx_frame_timeout}
          disabled={!editMode}
        />
        {#if validationErrors.rx_frame_timeout}
          <p class="text-destructive text-sm">{validationErrors.rx_frame_timeout}</p>
        {/if}
      </div>
    </div>
  {/if}

  <!-- Header with Edit/Save/Cancel buttons -->
  <div class="flex justify-between items-center">
    <div>
    </div>
    
    <div class="flex gap-2">
      {#if editMode}
        <!-- Save/Cancel buttons in edit mode -->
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
          onclick={resetEthercatConfig}
        >
          Reset
        </Button>
      {:else}
        <!-- Edit button in view mode -->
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
</div>