<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { Switch } from "$lib/components/ui/switch";
  import { logger } from "$lib/utils/logger";
  import type { Ethercat } from "$lib/types/controller.types";
  import { ethercat } from "$lib/stores/controller/ethercat.svelte";

  // Props definition
  let {
    editMode = false,
    onSave,
    onCancel,
    onEdit
  } = $props<{
    editMode?: boolean;
    onSave: (data: Ethercat) => void;
    onCancel: () => void;
    onEdit: () => void;
  }>();
  
  // Local state for editing - using $state for reactivity
  let ethercatConfig = $state<Ethercat | null>(null);
  let originalConfig = $state<Ethercat | null>(null);
  let validationErrors = $state<Record<string, string>>({});

  // Initialize editing state when component mounts
  $effect(() => {
    const config = ethercat.getEthercatConfig();
    if (!config) return;
    
    // Create deep copies to avoid reference issues
    try {
      ethercatConfig = JSON.parse(JSON.stringify(config));
      originalConfig = JSON.parse(JSON.stringify(config));
    } catch (error) {
      logger.error("Error initializing EtherCAT config:", error);
    }
  });

  // Derived value to check if there are unsaved changes
  const hasChanges = $derived(
    ethercatConfig && originalConfig
      ? JSON.stringify(ethercatConfig) !== JSON.stringify(originalConfig)
      : false
  );

  // Reset to original values
  function resetConfig(): void {
    if (!originalConfig) return;
    
    try {
      ethercatConfig = JSON.parse(JSON.stringify(originalConfig));
    } catch (error) {
      logger.error("Error resetting EtherCAT config:", error);
    }
  }

  // Handle save action
  function handleSave(): void {
    if (!ethercatConfig || !originalConfig) return;
    
    // Validate before saving
    if (validateConfig()) {
      onSave(ethercatConfig);
    }
  }

  // Handle cancel action
  function handleCancel(): void {
    resetConfig();
    onCancel();
  }
  
  // Basic validation - can be expanded
  function validateConfig(): boolean {
    if (!ethercatConfig) return false;
    
    validationErrors = {};
    let hasErrors = false;
    
    // Validate ethercat fields
    if (ethercatConfig.cycle_time !== undefined && (ethercatConfig.cycle_time <= 0 || isNaN(ethercatConfig.cycle_time))) {
      validationErrors.cycle_time = "Cycle time must be a positive number";
      hasErrors = true;
    }
    
    if (ethercatConfig.shift_time !== undefined && (ethercatConfig.shift_time < 0 || isNaN(ethercatConfig.shift_time))) {
      validationErrors.shift_time = "Shift time must be a non-negative number";
      hasErrors = true;
    }
    
    if (ethercatConfig.rx_frame_timeout !== undefined && (ethercatConfig.rx_frame_timeout <= 0 || isNaN(ethercatConfig.rx_frame_timeout))) {
      validationErrors.rx_frame_timeout = "RX frame timeout must be a positive number";
      hasErrors = true;
    }
    
    return !hasErrors;
  }
</script>

<div class="grid gap-4 py-4">
  <!-- Header with Edit/Save/Cancel buttons -->
  <div class="flex justify-between items-center">
    <div>
      <h3 class="text-lg font-medium">EtherCAT Configuration</h3>
      <p class="text-sm text-muted-foreground">
        Configure EtherCAT communication parameters
      </p>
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
          onclick={resetConfig}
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

  {#if ethercatConfig}
    <div class="grid gap-4">
      <!-- ESI File Path -->
      <div class="grid gap-2">
        <Label>ESI File Path:</Label>
        <Input 
          type="text" 
          value={ethercatConfig?.esi_file_path || ''}
          onchange={(e) => {
            const target = e.currentTarget as HTMLInputElement;
            if (ethercatConfig) {
              ethercatConfig.esi_file_path = target.value;
            }
          }}
          disabled={!editMode}
        />
        {#if validationErrors.esi_file_path}
          <p class="text-destructive text-sm">{validationErrors.esi_file_path}</p>
        {/if}
      </div>

      <!-- Prioritize ESI Config -->
      <div class="flex items-center gap-2">
        <Switch 
          checked={ethercatConfig?.prioritize_esi_config || false}
          onchange={(e) => {
            if (ethercatConfig) {
              ethercatConfig.prioritize_esi_config = e.target.checked;
            }
          }}
          disabled={!editMode}
        />
        <Label>Prioritize ESI Configuration</Label>
        {#if validationErrors.prioritize_esi_config}
          <p class="text-destructive text-sm">{validationErrors.prioritize_esi_config}</p>
        {/if}
      </div>

      <!-- Cycle Time -->
      <div class="grid gap-2">
        <Label>Cycle Time (ns):</Label>
        <Input 
          type="number" 
          value={ethercatConfig?.cycle_time || 0}
          onchange={(e) => ethercatConfig && (ethercatConfig.cycle_time = Number(e.target.value))}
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
          value={ethercatConfig?.shift_time || 0}
          onchange={(e) => ethercatConfig && (ethercatConfig.shift_time = Number(e.target.value))}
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
          value={ethercatConfig?.rx_frame_timeout || 0}
          onchange={(e) => ethercatConfig && (ethercatConfig.rx_frame_timeout = Number(e.target.value))}
          disabled={!editMode}
        />
        {#if validationErrors.rx_frame_timeout}
          <p class="text-destructive text-sm">{validationErrors.rx_frame_timeout}</p>
        {/if}
      </div>
    </div>
  {/if}
</div>
