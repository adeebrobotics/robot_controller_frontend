<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { Separator } from "$lib/components/ui/separator";
  import { controller } from "$lib/stores/controller";
  import { createEventDispatcher, onDestroy } from 'svelte';
  import EditModeToggle from "./shared/EditModeToggle.svelte";
  import { validateEthercatConfig } from "./shared/validation";
  
  // Get controller data from the store
  let controllerData: any = null;
  const unsubscribe = controller.subscribe(value => {
    controllerData = value;
  });
  
  // Cleanup subscriptions when component is destroyed
  onDestroy(() => {
    unsubscribe();
  });
  
  // State management for accordion
  let activeSection: 'ethernet' | 'ethercat' | null = null;
  
  // Edit mode state
  let editMode = false;
  
  // Form data - initialize with default values
  let ethernetConfig = {
    interface_name: 'enp86s0',
    interface_name_mac: 'en7',
    interface_name_win: 'ASIX USB to Gigabit Ethernet Family Adapter',
    interface_name_win_belkin: 'Realtek Gaming USB 2.5GbE Family Controller',
    prioritize_usr_space_eth_drv: false
  };
  
  let ethercatConfig = {
    esi_file_path: 'ESI/',
    prioritize_esi_config: false,
    cycle_time: 4000,
    shift_time: 30,
    rx_frame_timeout: 750
  };
  
  // Update form data when controller data changes
  $: if (controllerData) {
    ethernetConfig = {
      ...ethernetConfig,
      interface_name: controllerData.ethernet?.interface_name || 'enp86s0',
      interface_name_mac: controllerData.ethernet?.interface_name_mac || 'en7',
      interface_name_win: controllerData.ethernet?.interface_name_win || 'ASIX USB to Gigabit Ethernet Family Adapter',
      interface_name_win_belkin: controllerData.ethernet?.interface_name_win_belkin || 'Realtek Gaming USB 2.5GbE Family Controller',
      prioritize_usr_space_eth_drv: controllerData.ethernet?.prioritize_usr_space_eth_drv || false
    };
    
    ethercatConfig = {
      ...ethercatConfig,
      esi_file_path: controllerData.ethercat?.esi_file_path || 'ESI/',
      prioritize_esi_config: controllerData.ethercat?.prioritize_esi_config || false,
      cycle_time: controllerData.ethercat?.cycle_time || 4000,
      shift_time: controllerData.ethercat?.shift_time || 30,
      rx_frame_timeout: controllerData.ethercat?.rx_frame_timeout || 750
    };
  }
  
  // Store original values for detecting changes
  let originalEthernetConfig = { ...ethernetConfig };
  let originalEthercatConfig = { ...ethercatConfig };
  
  // Validation errors
  let validationErrors: Record<string, string> = {};
  
  // Check if form has been modified
  $: formChanged = JSON.stringify(ethernetConfig) !== JSON.stringify(originalEthernetConfig) || 
                   JSON.stringify(ethercatConfig) !== JSON.stringify(originalEthercatConfig);
  
  function toggleSection(section: 'ethernet' | 'ethercat'): void {
    if (activeSection === section) {
      activeSection = null;
    } else {
      activeSection = section;
    }
  }
  
  function toggleEditMode(): void {
    editMode = !editMode;
    validationErrors = {};
  }
  
  async function saveConfiguration(): Promise<void> {
    // Validate the configuration
    const ethercatValidation = validateEthercatConfig(ethercatConfig);
    
    if (!ethercatValidation.valid) {
      validationErrors = ethercatValidation.errors;
      return;
    }
    
    // Clear validation errors
    validationErrors = {};
    
    // Update the controller store
    try {
      controller.update(current => ({
        ...current,
        ethernet: {
          ...current.ethernet,
          ...ethernetConfig
        },
        ethercat: {
          ...current.ethercat,
          ...ethercatConfig
        }
      }));
      
      // Update original values after saving
      originalEthernetConfig = { ...ethernetConfig };
      originalEthercatConfig = { ...ethercatConfig };
      
      // Exit edit mode
      editMode = false;
    } catch (err) {
      console.error('Error saving configuration:', err);
    }
  }
  
  function resetConfiguration(): void {
    // Reset to original values
    ethernetConfig = { ...originalEthernetConfig };
    ethercatConfig = { ...originalEthercatConfig };
    validationErrors = {};
  }
</script>

<div class="grid gap-4 py-4">
  <!-- Edit Controls -->
  <div class="flex justify-end gap-2">
    <EditModeToggle
      bind:editMode
      hasChanges={formChanged}
      onSave={saveConfiguration}
      onReset={resetConfiguration}
    />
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
