<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  
  import { DEBUG } from '$lib/config/debug';
  import { logger } from '$lib/utils/logger';
  import { Button } from "$lib/components/ui/button";
  import { Label } from "$lib/components/ui/label";
  import { Input } from "$lib/components/ui/input";
  import * as Select from "$lib/components/ui/select";
  import * as Dialog from "$lib/components/ui/dialog";
  import ConfigManager from "$lib/components/config_dialogs/shared/ConfigManager.svelte";
  import { connection } from '$lib/stores/system/index.svelte';
  import { controllerStore as controller } from "$lib/stores/controller/index.svelte";
  import { Badge } from '$lib/components/ui/badge';
  import { Separator } from '$lib/components/ui/separator';
  import { toast } from 'svelte-sonner';
  
  // Local reactive state variables
  let connectionError = $state("");
  let serverAddress = $state(connection.serverAddress());
  let serverPort = $state(connection.serverPort());
  let configDialogOpen = $state(false);
  
  let selectedComponentType = $state("");
  let loading = $state(false);
  let saving = $state(false);
  let hasChanges = $state(false);

  // Config file management
  let configFiles = $state<string[]>([]);
  let selectedConfigFile = $state<string>("");
  let defaultConfigConfirmOpen = $state(false);
  let saveAsDialogOpen = $state(false);
  let saveAsFilename = $state("");

  $effect(() => {
    hasChanges = controller.hasChanges();
  });

  // Clean up subscription when component is destroyed
  onDestroy(() => {
  });

  const configSections = [
    { id: "ethernet", name: "Ethernet", icon: "🖧" },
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
  // Use connection store values directly - baseUrl is a proxy path (/api), not a full URL
  onMount(async () => {
    if (DEBUG) logger.debug('Settings panel mounted', { isConnected: connection.isConnected() });
    if (connection.isConnected()) {
      try {
        // Use connection store values directly - they are the source of truth for address/port
        const addr = connection.serverAddress();
        const port = connection.serverPort();
        if (DEBUG) logger.debug('Settings: initializing from connection store', { serverAddress: addr, serverPort: port });
        if (addr != null && addr !== '') serverAddress = addr;
        if (port != null && port !== '') serverPort = port;
        await updateStatus();
        if (DEBUG) logger.debug('Settings initialized with server config', { serverAddress, serverPort });
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        const stack = error instanceof Error ? error.stack : undefined;
        logger.warn('Settings: could not initialize server config', { error: msg, stack });
        // Keep existing serverAddress/serverPort from initial state; no user-facing error for mount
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
          if (DEBUG) console.log('Connected to server', { version: connection.softwareVersion() });
          await updateStatus();
        } else {
          throw new Error(connection.connectionError() || 'Unknown connection error');
        }
      } catch (error) {
        connectionError = error instanceof Error ? error.message : 'Failed to connect';
        console.error('Failed to connect:', error);
      }
    } else {
      // Toggle connection to disconnect
      await connection.toggleConnection();
    }
  }

  function createNewItem(type: string) {
    // Create new item based on type
    // TODO: use a (the createNewItem) function from the store instead
    switch (type) {
      case 'axis': return { enco_offst: 0, enco_resol: 20, gear_ratio: 1, slv_idx: 0, linear: true };
      case 'camera': return controller.createNewCamera();
      case 'conveyor': return { width: 400, length: 1000, cam_idx_vec: [], pos: [0, 0, 0, 0, 0, 0], descend_dist: 10, end_eff_delay: 0.1 };
      case 'container':return {width: 80.0, length: 325.0, height: 3.0, width_space: 0.0, length_space: 15.0, cam_idx_vec: [0], pos: [-160.0, -142.5, 831.0, 0.0, 0.0, 90.0], descend_dist: 30.0}
      case 'part': return controller.createNewPart();
      case 'cycle': return { grp_idx: 0, cnv_idx: 0, cnt_idx: 0, prt_idx: 0, prcn: 120, cnv_pickup_timeout: 2.0, cnv_spd: 30.0, cycle_type: 'CnvToCnt',start_signal: { axs_idx: 1, bit_off: 18, delay: 0.1 }, done_signal: { axs_idx: 1, bit_off: 19 , delay: 0.1 }};
      
      case 'group': 
        return { 
          axs_idx_vec: [0, 1, 2, 3, 4, 5], 
          pos: [0, 0, 0, 0, 0, 0], 
          blending: 'quintic', 
          group_type: { 
            
            
             "SerialDH": {
                "model_name": "KUKA",
                "theta": [0,0,0,0,0,0], "a": [0,0,0,0,0,0], "d": [0,0,0,0,0,0], "alpha": [0,0,0,0,0,0],
                "joint_type": ["Revolute","Revolute","Revolute","Revolute","Revolute","Revolute"]
             }
          } 
        };
      default: return {};
    }
  }

  function openConfigDialog(type: string) {
    // #region agent log
    logger.debug('[DEBUG-H3,H4] Settings button clicked', { type, beforeState: configDialogOpen });
    // #endregion
    
    selectedComponentType = type;
    configDialogOpen = true;
    
    // #region agent log
    logger.debug('[DEBUG-H3,H4] Dialog state set', { afterState: configDialogOpen, selectedType: selectedComponentType });
    // #endregion
  }

  function closeConfigDialog() {
    configDialogOpen = false;
  }

  // Load config files list from server
  async function loadConfigFiles() {
    if (DEBUG) logger.debug('Settings: loading config files');
    try {
      await controller.listConfigFiles();
      configFiles = controller.availableConfigFiles();
      if (DEBUG) logger.debug('Settings: config files loaded', { count: configFiles.length });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      logger.error('Settings: failed to load config files', { error: msg, detail: e });
    }
  }

  // Handle config file selection from dropdown
  function handleConfigFileSelect(value: string | undefined) {
    if (value && value !== "") {
      selectedConfigFile = value;
      if (DEBUG) logger.debug('Settings: config file selected', { file: value });
      // Show confirmation dialog only - no save
      defaultConfigConfirmOpen = true;
    }
  }

  // Save Config: save current config to same file (overwrite)
  async function writeToServer() {
    saving = true;
    if (DEBUG) logger.debug('Settings: saving config to same file');
    try {
      await controller.writeToServer('');
      hasChanges = false;
      toast.success("Configuration saved successfully");
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      logger.error('Settings: failed to save configuration', { error: errorMessage, detail: e });
      toast.error(`Failed to save configuration: ${errorMessage}`);
    } finally {
      saving = false;
    }
  }

  // Save As: save current config to a new file
  async function saveAsConfig() {
    if (!saveAsFilename.trim()) {
      toast.error('Please enter a filename');
      return;
    }

    // Ensure filename ends with .yml
    let filename = saveAsFilename.trim();
    if (!filename.endsWith('.yml') && !filename.endsWith('.yaml')) {
      filename = filename + '.yml';
    }

    saving = true;
    if (DEBUG) logger.debug('Settings: saving config as new file', { filename });
    try {
      await controller.writeToServer(filename);
      hasChanges = false;
      toast.success(`Configuration saved as ${filename}`);
      saveAsDialogOpen = false;
      saveAsFilename = '';
      // Refresh file list
      await loadConfigFiles();
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      logger.error('Settings: failed to save configuration as', { error: errorMessage, detail: e });
      toast.error(`Failed to save configuration: ${errorMessage}`);
    } finally {
      saving = false;
    }
  }

  function resetConfig() {
    controller.resetConfig();
    updateStatus();
  }

  async function updateStatus() {
    hasChanges = controller.hasChanges();
  }
</script>

<div class="relative flex flex-col items-start gap-8">
  <form class="grid w-full items-start gap-6">

    <!-- <fieldset class="grid gap-6 rounded-lg border p-4 min-w-80">
      <legend class="-ml-1 px-1 text-sm font-medium">Connection Setting</legend> -->
      
      <!-- Server Connection -->
      <!-- <div class="grid gap-4">
          <div class="flex items-end gap-4">
            <div class="grid gap-2 flex-1">
              <Input 
                id="server-address"
                bind:value={serverAddress}
                placeholder="127.0.0.1"
                disabled={connection.isConnected()}
              />
            </div>
            <div class="grid gap-2">
              <Input 
                id="server-port"
                bind:value={serverPort}
                placeholder="55000"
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
    </fieldset> -->

    <!-- Config Sections -->
    <fieldset class="grid gap-6 rounded-lg border p-4">
      <legend class="-ml-1 px-1 text-sm font-medium">Configuration 
        {#if hasChanges}  
          <span class="ml-1 cursor-help" title="Unsaved configuration changes">⚠️</span>
        {/if}
      </legend>

      <!-- Server Operations -->
      <div class="grid gap-4 mb-4">
        <!-- Load Config: Dropdown -->
        <div class="flex flex-col gap-2">
          <Label for="config-file-select">Load Config File</Label>
          <Select.Root
            type="single"
            onValueChange={(v) => handleConfigFileSelect(v)}
            disabled={!connection.isConnected() || configFiles.length === 0}
          >
            <Select.Trigger class="w-full">
              {selectedConfigFile || "Select config file to set as default..."}
            </Select.Trigger>
            <Select.Content>
              {#if configFiles.length === 0}
                <Select.Item value="" disabled>No config files available</Select.Item>
              {:else}
                {#each configFiles as file}
                  <Select.Item value={file}>{file}</Select.Item>
                {/each}
              {/if}
            </Select.Content>
          </Select.Root>
        </div>

        <!-- Action Buttons -->
        <div class="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onclick={writeToServer}
            disabled={loading || saving || !hasChanges || !connection.isConnected()}
          >
            {saving ? "Saving..." : "Save Config"}
          </Button>
          <Button
            variant="default"
            size="sm"
            onclick={() => saveAsDialogOpen = true}
            disabled={loading || saving || !connection.isConnected()}
          >
            Save As...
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
            disabled={!connection.isConnected()}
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

  <!-- Default Config Confirmation Dialog -->
  <Dialog.Root bind:open={defaultConfigConfirmOpen}>
    <Dialog.Content>
      <Dialog.Header>
        <Dialog.Title>Config File Selected</Dialog.Title>
        <Dialog.Description>
          This config ({selectedConfigFile}) will be loaded next time automatically as default.
        </Dialog.Description>
      </Dialog.Header>
      <Dialog.Footer>
        <Button onclick={() => defaultConfigConfirmOpen = false}>
          OK
        </Button>
      </Dialog.Footer>
    </Dialog.Content>
  </Dialog.Root>

  <!-- Save As Dialog -->
  <Dialog.Root bind:open={saveAsDialogOpen}>
    <Dialog.Content>
      <Dialog.Header>
        <Dialog.Title>Save Configuration As</Dialog.Title>
        <Dialog.Description>
          Enter a filename to save the configuration. The file will be saved in the config_files/ directory.
        </Dialog.Description>
      </Dialog.Header>
      <div class="grid gap-4 py-4">
        <div class="grid gap-2">
          <Label for="save-as-filename">Filename</Label>
          <div class="flex items-center gap-2">
            <span class="text-sm text-muted-foreground">config_files/</span>
            <Input
              id="save-as-filename"
              bind:value={saveAsFilename}
              placeholder="my_config.yml"
              onkeydown={(e) => {
                if (e.key === 'Enter' && saveAsFilename.trim()) {
                  saveAsConfig();
                }
              }}
            />
          </div>
          <p class="text-sm text-muted-foreground">
            Must end with .yml or .yaml (will be added automatically if missing)
          </p>
        </div>
      </div>
      <Dialog.Footer>
        <Button variant="outline" onclick={() => { saveAsDialogOpen = false; saveAsFilename = ''; }}>
          Cancel
        </Button>
        <Button 
          onclick={saveAsConfig}
          disabled={!saveAsFilename.trim() || saving}
        >
          {saving ? "Saving..." : "Save"}
        </Button>
      </Dialog.Footer>
    </Dialog.Content>
  </Dialog.Root>
</div>