<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { controller } from "$lib/stores/controller";
  import { Badge } from "$lib/components/ui/badge";
  
  // Get controller data from the store
  let controllerData: any;
  const unsubscribe = controller.subscribe(value => {
    controllerData = value;
  });
  
  // Cleanup subscription when component is destroyed
  import { onDestroy } from 'svelte';
  onDestroy(unsubscribe);
  
  // Edit mode state and active section management
  let editMode = false;
  let activeSection = 'ethernet'; // Default open section
  
  // Initialize configurations from controller data
  let ethernetConfig: any = {};
  let ethercatConfig: any = {};
  let validationErrors: any = {};
  
  // Create working copies for editing
  let originalEthernetConfig: any = {};
  let originalEthercatConfig: any = {};
  
  // Load data from controller store
  $: if (controllerData?.ethernet) {
    ethernetConfig = { ...controllerData.ethernet };
    originalEthernetConfig = { ...controllerData.ethernet };
  }
  
  $: if (controllerData?.ethercat) {
    ethercatConfig = { ...controllerData.ethercat };
    originalEthercatConfig = { ...controllerData.ethercat };
  }
  
  // Check if forms have been modified
  $: ethernetFormChanged = JSON.stringify(ethernetConfig) !== JSON.stringify(originalEthernetConfig);
  $: ethercatFormChanged = JSON.stringify(ethercatConfig) !== JSON.stringify(originalEthercatConfig);
  $: formChanged = ethernetFormChanged || ethercatFormChanged;
  
  // Toggle section visibility
  function toggleSection(section: string): void {
    if (activeSection === section) {
      activeSection = '';
    } else {
      activeSection = section;
    }
  }
  
  // Toggle edit mode
  function toggleEditMode(): void {
    if (editMode && formChanged) {
      // Save configuration if in edit mode with changes
      saveConfigurations();
    } else {
      // Toggle edit mode
      editMode = !editMode;
    }
  }
  
  // Cancel edits and reset to original values
  function cancelEdit(): void {
    ethernetConfig = { ...originalEthernetConfig };
    ethercatConfig = { ...originalEthercatConfig };
    editMode = false;
  }
  
  // Reset configurations to original values (when there are unsaved changes)
  function resetConfigurations(): void {
    ethernetConfig = { ...originalEthernetConfig };
    ethercatConfig = { ...originalEthercatConfig };
  }
  
  // Save configurations to controller store
  function saveConfigurations(): void {
    // Validate before saving
    const hasErrors = validateConfigurations();
    
    if (hasErrors) {
      return;
    }
    
    // Update controller store
    controller.update(current => {
      const updatedController = { ...current };
      
      if (ethernetFormChanged) {
        updatedController.ethernet = { ...ethernetConfig };
      }
      
      if (ethercatFormChanged) {
        updatedController.ethercat = { ...ethercatConfig };
      }
      
      return updatedController;
    });
    
    // Update original values after saving
    originalEthernetConfig = { ...ethernetConfig };
    originalEthercatConfig = { ...ethercatConfig };
    
    // Exit edit mode
    editMode = false;
  }
  
  // Basic validation - can be expanded
  function validateConfigurations(): boolean {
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
    
    return hasErrors;
  }
</script>

<div class="grid gap-4 py-4">
  <!-- Edit Controls -->
  <div class="flex justify-between items-center">
    <h3 class="text-lg font-medium">EtherCAT Settings</h3>
    <div class="flex gap-2">
      <Button size="sm" variant={editMode ? 'outline' : 'default'} on:click={toggleEditMode}>
        {editMode ? 'Save' : 'Edit'}
      </Button>
      {#if editMode}
        <Button size="sm" variant="outline" on:click={cancelEdit}>Cancel</Button>
      {/if}
    </div>
  </div>

  <!-- Ethernet Configuration Section -->
  <div class="rounded-md border overflow-hidden">
    <div 
      class="bg-muted p-3 flex justify-between items-center cursor-pointer"
      on:click={() => toggleSection('ethernet')}
      on:keydown={(e) => { if (e.key === 'Enter' || e.key === ' ') toggleSection('ethernet'); }}
      tabindex="0"
      role="button"
      aria-expanded={activeSection === 'ethernet'}
      aria-controls="ethernet-content"
    >
      <h3 class="text-lg font-medium">Ethernet Configuration</h3>
      <div class="text-muted-foreground">
        {activeSection === 'ethernet' ? '▼' : '▶'}
      </div>
    </div>
    
    {#if activeSection === 'ethernet'}
      <div id="ethernet-content" class="p-4 bg-card">
        <div class="grid gap-6">
          <!-- Interface Names -->
          <div class="grid gap-2">
            <Label>Linux Interface Name:</Label>
            <Input 
              type="text" 
              bind:value={ethernetConfig.interface_name}
              disabled={!editMode}
            />
          </div>

          <div class="grid gap-2">
            <Label>macOS Interface Name:</Label>
            <Input 
              type="text" 
              bind:value={ethernetConfig.interface_name_mac}
              disabled={!editMode}
            />
          </div>

          <div class="grid gap-2">
            <Label>Windows Interface Name:</Label>
            <Input 
              type="text" 
              bind:value={ethernetConfig.interface_name_win}
              disabled={!editMode}
            />
          </div>

          <div class="grid gap-2">
            <Label>Windows Belkin Interface Name:</Label>
            <Input 
              type="text" 
              bind:value={ethernetConfig.interface_name_win_belkin}
              disabled={!editMode}
            />
          </div>

          <div class="grid gap-2">
            <Label>Prioritize User Space Driver:</Label>
            <div class="flex items-center">
              <input
                type="checkbox"
                bind:checked={ethernetConfig.prioritize_usr_space_eth_drv}
                disabled={!editMode}
                class="mr-2"
              />
              <span class="text-sm text-muted-foreground">Enable user space ethernet driver</span>
            </div>
          </div>
        </div>
      </div>
    {/if}
  </div>

  <!-- EtherCAT Configuration Section -->
  <div class="rounded-md border overflow-hidden">
    <div 
      class="bg-muted p-3 flex justify-between items-center cursor-pointer"
      on:click={() => toggleSection('ethercat')}
      on:keydown={(e) => { if (e.key === 'Enter' || e.key === ' ') toggleSection('ethercat'); }}
      tabindex="0"
      role="button"
      aria-expanded={activeSection === 'ethercat'}
      aria-controls="ethercat-content"
    >
      <h3 class="text-lg font-medium">EtherCAT Configuration</h3>
      <div class="text-muted-foreground">
        {activeSection === 'ethercat' ? '▼' : '▶'}
      </div>
    </div>
    
    {#if activeSection === 'ethercat'}
      <div id="ethercat-content" class="p-4 bg-card">
        <div class="grid gap-6">
          <!-- ESI File Path -->
          <div class="grid gap-2">
            <Label>ESI File Path:</Label>
            <Input 
              type="text" 
              bind:value={ethercatConfig.esi_file_path}
              disabled={!editMode}
            />
            {#if validationErrors.esi_file_path}
              <p class="text-destructive text-sm">{validationErrors.esi_file_path}</p>
            {/if}
          </div>

          <!-- Prioritize ESI Config -->
          <div class="grid gap-2">
            <Label>Prioritize ESI Config:</Label>
            <div class="flex items-center">
              <input
                type="checkbox"
                bind:checked={ethercatConfig.prioritize_esi_config}
                disabled={!editMode}
                class="mr-2"
              />
              <span class="text-sm text-muted-foreground">Enable ESI configuration priority</span>
            </div>
          </div>

          <!-- Cycle Time -->
          <div class="grid gap-2">
            <Label>Cycle Time (ns):</Label>
            <Input 
              type="number" 
              bind:value={ethercatConfig.cycle_time}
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
              bind:value={ethercatConfig.shift_time}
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
              bind:value={ethercatConfig.rx_frame_timeout}
              disabled={!editMode}
            />
            {#if validationErrors.rx_frame_timeout}
              <p class="text-destructive text-sm">{validationErrors.rx_frame_timeout}</p>
            {/if}
          </div>
        </div>
      </div>
    {/if}
  </div>
</div>
