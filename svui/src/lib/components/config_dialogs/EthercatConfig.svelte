<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { Separator } from "$lib/components/ui/separator";
  import { controllerStore } from "$lib/stores/controllerStore.ts.bak";
  import { createEventDispatcher, onDestroy } from 'svelte';
  import EditModeToggle from "./shared/EditModeToggle.svelte";
  import { validateEthercatConfig } from "./shared/validation";
  import useApiStore from "$lib/stores/useApiStore.bak";
  
  // Get controller data from the store
  let controllerData: any = null;
  const unsubscribeController = controllerStore.subscribe(value => {
    controllerData = value;
  });
  
  // Get loading and error state from the store
  let loading = false;
  const unsubscribeLoading = controllerStore.loading.subscribe(value => {
    loading = value;
  });
  
  let error = null;
  const unsubscribeError = controllerStore.error.subscribe(value => {
    error = value;
  });
  
  // Cleanup subscriptions when component is destroyed
  onDestroy(() => {
    unsubscribeController();
    unsubscribeLoading();
    unsubscribeError();
  });
  
  // State management for accordion
  let activeSection: 'ethernet' | 'ethercat' | null = null;
  
  // Edit mode state
  let editMode = false;
  
  // Form data - initialize with default values
  let ethernetConfig = {
    networkState: 'Initialized',
    ethernetMode: 'Op Mode',
    prioritizeUserSpace: false
  };
  
  let ethercatConfig = {
    esiFilePath: 'ESI/',
    prioritizeEsiConfig: false,
    cycleTime: 4000,
    shiftTime: 30
  };
  
  // Update form data when controller data changes
  $: if (controllerData) {
    ethernetConfig = {
      ...ethernetConfig,
      prioritizeUserSpace: controllerData.ethernet?.prioritize_usr_space_eth_drv || false
    };
    
    ethercatConfig = {
      ...ethercatConfig,
      esiFilePath: controllerData.ethercat?.esi_file_path || 'ESI/',
      prioritizeEsiConfig: controllerData.ethercat?.prioritize_esi_config || false,
      cycleTime: controllerData.ethercat?.cycle_time || 4000,
      shiftTime: controllerData.ethercat?.shift_time || 30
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
  
  async function initNetwork(): Promise<void> {
    try {
      const response = await useApiStore.initNetwork();
      if (response.success) {
        ethernetConfig.networkState = 'Initialized';
      } else {
        console.error('Failed to initialize network:', response.message);
      }
    } catch (err) {
      console.error('Error initializing network:', err);
    }
  }
  
  function toggleEditMode(): void {
    editMode = !editMode;
    validationErrors = {};
  }
  
  async function saveConfiguration(): Promise<void> {
    // Validate the configuration
    const ethercatValidation = validateEthercatConfig({
      esi_file_path: ethercatConfig.esiFilePath,
      prioritize_esi_config: ethercatConfig.prioritizeEsiConfig,
      cycle_time: ethercatConfig.cycleTime,
      shift_time: ethercatConfig.shiftTime
    });
    
    if (!ethercatValidation.valid) {
      validationErrors = ethercatValidation.errors;
      return;
    }
    
    // Clear validation errors
    validationErrors = {};
    
    // Update the controller store
    try {
      // Update Ethernet config
      await controllerStore.updateEthernetConfig({
        prioritize_usr_space_eth_drv: ethernetConfig.prioritizeUserSpace
      });
      
      // Update EtherCAT config
      await controllerStore.updateEthercatConfig({
        esi_file_path: ethercatConfig.esiFilePath,
        prioritize_esi_config: ethercatConfig.prioritizeEsiConfig,
        cycle_time: ethercatConfig.cycleTime,
        shift_time: ethercatConfig.shiftTime
      });
      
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
      saving={loading}
    />
  </div>

  {#if error}
    <div class="bg-destructive/20 text-destructive p-3 rounded-md mb-4">
      <p class="font-medium">Error</p>
      <p class="text-sm">{error.message}</p>
    </div>
  {/if}
  
  {#if Object.keys(validationErrors).length > 0}
    <div class="bg-amber-100 text-amber-800 p-3 rounded-md mb-4">
      <p class="font-medium">Validation Errors</p>
      <ul class="list-disc list-inside text-sm">
        {#each Object.entries(validationErrors) as [field, message]}
          <li>{field}: {message}</li>
        {/each}
      </ul>
    </div>
  {/if}
  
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
          <!-- Network State -->
          <div class="grid gap-2">
            <Label>Network State:</Label>
            <div class="flex gap-2 items-center">
              <div class="bg-muted p-2 rounded-md flex-1">
                {ethernetConfig.networkState}
              </div>
              <Button size="sm" on:click={initNetwork} disabled={!editMode}>Init Network</Button>
            </div>
          </div>
          
          <!-- Ethernet Mode -->
          <div class="grid gap-2">
            <Label>Ethernet Mode:</Label>
            <div class="flex gap-2">
              <Button 
                size="sm" 
                variant={ethernetConfig.ethernetMode === 'Op Mode' ? 'default' : 'outline'}
                on:click={() => ethernetConfig.ethernetMode = 'Op Mode'}
                disabled={!editMode}
              >
                Op Mode
              </Button>
              <Button 
                size="sm" 
                variant={ethernetConfig.ethernetMode === 'Pre-Op Mode' ? 'default' : 'outline'}
                on:click={() => ethernetConfig.ethernetMode = 'Pre-Op Mode'}
                disabled={!editMode}
              >
                Pre-Op Mode
              </Button>
            </div>
          </div>
          
          <!-- Prioritize User Space -->
          <div class="grid gap-2">
            <Label>Prioritize User Space Ethernet Driver:</Label>
            <div class="flex gap-2">
              <Button 
                size="sm" 
                variant={ethernetConfig.prioritizeUserSpace ? 'default' : 'outline'}
                on:click={() => ethernetConfig.prioritizeUserSpace = true}
                disabled={!editMode}
              >
                Yes
              </Button>
              <Button 
                size="sm" 
                variant={!ethernetConfig.prioritizeUserSpace ? 'default' : 'outline'}
                on:click={() => ethernetConfig.prioritizeUserSpace = false}
                disabled={!editMode}
              >
                No
              </Button>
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
            <Label for="esi-path">ESI File Path:</Label>
            <Input id="esi-path" bind:value={ethercatConfig.esiFilePath} disabled={!editMode} />
            {#if validationErrors.esi_file_path}
              <p class="text-destructive text-sm">{validationErrors.esi_file_path}</p>
            {/if}
          </div>
          
          <!-- Prioritize ESI Config -->
          <div class="grid gap-2">
            <Label>Prioritize ESI Config:</Label>
            <div class="flex gap-2">
              <Button 
                size="sm" 
                variant={ethercatConfig.prioritizeEsiConfig ? 'default' : 'outline'}
                on:click={() => ethercatConfig.prioritizeEsiConfig = true}
                disabled={!editMode}
              >
                Yes
              </Button>
              <Button 
                size="sm" 
                variant={!ethercatConfig.prioritizeEsiConfig ? 'default' : 'outline'}
                on:click={() => ethercatConfig.prioritizeEsiConfig = false}
                disabled={!editMode}
              >
                No
              </Button>
            </div>
          </div>
          
          <!-- Cycle Time -->
          <div class="grid gap-2">
            <Label for="cycle-time">Cycle Time (ns):</Label>
            <Input id="cycle-time" type="number" bind:value={ethercatConfig.cycleTime} disabled={!editMode} />
            {#if validationErrors.cycle_time}
              <p class="text-destructive text-sm">{validationErrors.cycle_time}</p>
            {/if}
          </div>
          
          <!-- Shift Time -->
          <div class="grid gap-2">
            <Label for="shift-time">Shift Time (ms)):</Label>
            <Input id="shift-time" type="number" bind:value={ethercatConfig.shiftTime} disabled={!editMode} />
            {#if validationErrors.shift_time}
              <p class="text-destructive text-sm">{validationErrors.shift_time}</p>
            {/if}
          </div>
        </div>
      </div>
    {/if}
  </div>
  

</div>
