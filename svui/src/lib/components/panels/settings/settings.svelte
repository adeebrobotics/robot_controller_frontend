<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  
  import { logger } from '$lib/utils/logger';
  import { Button } from "$lib/components/ui/button";
  import { Label } from "$lib/components/ui/label";
  import { Switch } from "$lib/components/ui/switch";
  import { Input } from "$lib/components/ui/input";
  import ConfigManager from "$lib/components/config_dialogs/shared/ConfigManager.svelte";
  import { connection, isSimulationMode, setSimulationMode } from '$lib/stores/system/index.svelte';
  import { controllerStore as controller } from "$lib/stores/controller/index.svelte";
  import { Badge } from '$lib/components/ui/badge';
  import { Separator } from '$lib/components/ui/separator';
  import { toast } from 'svelte-sonner';
  
  // Local reactive state variables
  let connectionError = $state("");
  let serverAddress = $state(connection.serverAddress());
  let serverPort = $state(connection.serverPort());
  let configDialogOpen = $state(false);
  
  // Track dialog open state changes
  $effect(() => {
    console.log(`[Settings] configDialogOpen changed: ${configDialogOpen}`);
  });
  let selectedComponentType = $state("");
  let loading = $state(false);
  let saving = $state(false);
  let hasChanges = $state(false);

  $effect(() => {
    hasChanges = controller.hasChanges();
  });

  // Clean up subscription when component is destroyed
  onDestroy(() => {
  });

  const configSections = [
    { id: "ethercat", name: "Ethercat", icon: "⚡" },
    { id: "axis", name: "Axes", icon: "↔️" },
    { id: "group", name: "Groups", icon: "🤖" },
    { id: "camera", name: "Cameras", icon: "📷" },
    { id: "conveyor", name: "Conveyors", icon: "➡️" },
    { id: "container", name: "Containers", icon: "🧱" },
    { id: "part", name: "Parts", icon: "📦" },
    { id: "cycle", name: "Cycles", icon: "🔁"}
  ];

  // Initialize from system store on mount
  // TODO: Use $effect instead of onMount?
  onMount(async () => {
    // Initialize server address and port from current settings if connected
    if (connection.isConnected()) {
      try {
        const server = connection.getServer();
        // Access baseUrl from the config property
        const baseUrl = new URL(server.config.baseUrl);
        serverAddress = baseUrl.hostname;
        serverPort = baseUrl.port;
        await updateStatus();
      } catch (error) {
        logger.warn('Could not parse server URL', error);
      }
    }
  });

  async function toggleConnection() {
    if (!connection.isConnected()) {
      connectionError = "";
      try {
        // Initialize connection with the provided configuration
        connection.initConnection(serverAddress, serverPort);
        
        // Check connection
        await connection.checkConnection();
        
        if (connection.isConnected()) {
          logger.debug('Connected to server', { version: connection.softwareVersion() });
          await updateStatus();
        } else {
          throw new Error(connection.connectionError() || 'Unknown connection error');
        }
      } catch (error) {
        connectionError = error instanceof Error ? error.message : 'Failed to connect';
        logger.error('Connection failed:', error);
        console.error('Failed to connect:', error);
      }
    } else {
      // Toggle connection to disconnect
      await connection.toggleConnection();
      logger.debug('Disconnected from server');
    }
  }

  function toggleSimulationMode(checked: boolean) {
    // Update the simulation mode in the system store
    setSimulationMode(checked);
    
    // If we're connected, we need to reinitialize the server
    if (connection.isConnected()) {
      // Disconnect by toggling connection
      connection.toggleConnection();
    }
  }

  function createNewItem(type: string) {
    // Create new item based on type
    // TODO: use a (the createNewItem) function from the store instead
    switch (type) {
      case 'axis': return { enco_offst: 0, enco_resol: 1, gear_ratio: 1, slv_idx: 0, linear: true };
      case 'camera': return { id: `cam${controller.getCameras().length + 1}`, exposure_time: 0.01, pixel_size: 0.0055, focal_length: 16, pos: [0, 0, 0, 0, 0, 0], fixed_image_path: '' };
      case 'conveyor': return { width: 400, length: 1000, cam_idx_vec: [], pos: [0, 0, 0, 0, 0, 0], descend_dist: 10, end_eff_delay: 0.1 };
      case 'container':return {width: 80.0, length: 325.0, height: 3.0, width_space: 0.0, length_space: 15.0, cam_idx_vec: [0], pos: [-160.0, -142.5, 831.0, 0.0, 0.0, 90.0], descend_dist: 30.0}
      case 'part': return { label: 'New Part', width: 10, length: 10, height: 10, mass: 0.1, inertia_zz: 0.01, max_linear_error: 1.0 };
      case 'cycle': return { grp_idx: 0, cnv_idx: 0, cnt_idx: 0, prt_idx: 0, prcn: 120, cnv_pickup_timeout: 2.0, cnv_spd: 30.0, cycle_type: 'CnvToCnt',start_signal: { axs_idx: 1, bit_off: 18, delay: 0.1 }, done_signal: { axs_idx: 1, bit_off: 19 , delay: 0.1 }};
      
      case 'group': return { axs_idx_vec: [], pos: [0, 0, 0, 0, 0, 0], blending: 'default', group_type: { Delta: { base_radius: 100, base_offset: 20, upper_arm_length: 200, lower_arm_length: 400, platform_offset: 10, platform_radius: 30, motor_angles: [0, 120, 240], upper_arm_mass: 0.5, lower_arm_mass: 0.5, lower_plate_mass: 1.0, upper_arm_cm_radius: 0.1, upper_arm_cm_inertia: 0.01 } } };
      default: return {};
    }
  }

  function openConfigDialog(type: string) {
    console.log(`[Settings] Opening config dialog for type: ${type}`);
    selectedComponentType = type;
    configDialogOpen = true;
    console.log(`[Settings] Set configDialogOpen to: ${configDialogOpen}`);
  }

  function closeConfigDialog() {
    console.log(`[Settings] Manually closing config dialog`);
    configDialogOpen = false;
    console.log(`[Settings] Set configDialogOpen to: ${configDialogOpen}`);
  }

  // Server operations
  async function loadFromServer() {
    loading = true;
    try {
      await controller.loadFromServer();
      hasChanges = false;
      toast.success("Configuration loaded successfully");
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      toast.error(`Failed to load configuration: ${errorMessage}`);
    } finally {
      loading = false;
    }
  }

  async function writeToServer() {
    saving = true;
    try {
      await controller.writeToServer();
      hasChanges = false;
      toast.success("Configuration saved successfully");
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      toast.error(`Failed to save configuration: ${errorMessage}`);
    } finally {
      saving = false;
    }
  }

  function resetConfig() {
    controller.resetConfig();
    logger.info("Configuration reset to server state");
    updateStatus();
  }

  async function updateStatus() {
    hasChanges = controller.hasChanges();
  }
</script>

<div class="relative flex flex-col items-start gap-8">
  <form class="grid w-full items-start gap-6">
    <fieldset class="grid gap-6 rounded-lg border p-4 min-w-80">
      <legend class="-ml-1 px-1 text-sm font-medium">Connection Settings</legend>
      
      <!-- Simulation Mode Toggle -->
      <div class="flex items-center justify-between">
        <Label for="simulation-mode" class="text-sm font-medium">
          Simulation Mode
        </Label>
        <Switch
          id="simulation-mode"
          checked={isSimulationMode()}
          onCheckedChange={toggleSimulationMode}
        />
      </div>

      <Separator class="my-2" />

      <!-- Server Connection -->
      {#if !isSimulationMode()}
        <div class="grid gap-4">
          <div class="flex items-end gap-4">
            <div class="grid gap-2 flex-1">
              <Input 
                id="server-address"
                bind:value={serverAddress}
                placeholder="localhost"
                disabled={connection.isConnected()}
              />
            </div>
            <div class="grid gap-2">
              <Input 
                id="server-port"
                bind:value={serverPort}
                placeholder="5000"
                disabled={connection.isConnected()}
                class="w-24"
              />
            </div>
          </div>
          {#if connectionError}
            <div class="text-sm text-red-500">{connectionError}</div>
          {/if}
          <Button
            variant="outline"
            class="w-full"
            onclick={toggleConnection}
            disabled={loading || !serverAddress || !serverPort}
          >
            {connection.isConnected() ? "Disconnect" : "Connect"}
          </Button>
        </div>
      {/if}
    </fieldset>

    <!-- Config Sections -->
    <fieldset class="grid gap-6 rounded-lg border p-4">
      <legend class="-ml-1 px-1 text-sm font-medium">Configuration 
        {#if hasChanges}  
          <span class="ml-1 cursor-help" title="Unsaved configuration changes">⚠️</span>
        {/if}
      </legend>

      <!-- Server Operations -->
      <div class="flex items-center gap-4 mb-4">
        <div class="flex items-center gap-2">
          <!-- TODO: Do we need this? -->
          <!-- {#if connection.isConnected() && !connection.connectionError()}
            <Badge variant="outline" class="bg-green-50">
              Ready
            </Badge>
          {/if} -->
          <Button
            variant="default"
            size="sm"
            onclick={loadFromServer}
            disabled={loading || saving || !connection.isConnected()}
          >
            {loading ? "Loading..." : "Load Config"}
          </Button>
          <Button
            variant="default"
            size="sm"
            onclick={writeToServer}
            disabled={loading || saving || !hasChanges || !connection.isConnected()}
          >
            {saving ? "Saving..." : "Save Config"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onclick={resetConfig}
            disabled={loading || saving || !hasChanges}
          >
            Reset Config
          </Button>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-4">
        {#each configSections as section}
          <Button
            variant="outline"
            class="justify-start gap-2"
            onclick={() => openConfigDialog(section.id)}
            disabled={!connection.isConnected() && !isSimulationMode()}
          >
            <span>{section.icon}</span>
            <span>{section.name}</span>
          </Button>
        {/each}
      </div>
    </fieldset>

  </form>
  
  <!-- Config Dialog -->
  <ConfigManager
    store={controller}
    title={`${selectedComponentType.charAt(0).toUpperCase() + selectedComponentType.slice(1)} Configuration`}
    description={`Configure ${selectedComponentType} settings`}
    itemType={selectedComponentType}
    createNewItem={createNewItem}
    bind:open={configDialogOpen}
  />
</div>