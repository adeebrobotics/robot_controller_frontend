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
  import { ui } from '$lib/stores/system/ui.svelte';
  import { controllerStore as controller } from "$lib/stores/controller/index.svelte";
  import { CfgType } from '$lib/types/config.types';
  import { getEntityMetadata } from '$lib/adapters/entity-naming.adapter';
  import { Badge } from '$lib/components/ui/badge';
  import { Separator } from '$lib/components/ui/separator';
  import { toast } from 'svelte-sonner';
  import { activateConfigurationFile, readConfigurationFile } from '$lib/services/configuration.service';
  import { systemService } from '$lib/services/system.service';
  import {
    pauseStatusTrackingForRestart,
    startInitialPositionTracking
  } from '$lib/stores/system/runtime.svelte';
  import * as Tooltip from '$lib/components/ui/tooltip/index.js';
  import { FilePlus2, FolderOpen, Save } from '@lucide/svelte';
  
  // Local reactive state variables
  let connectionError = $state("");
  let serverAddress = $state(connection.serverAddress());
  let serverPort = $state(connection.serverPort());
  let configDialogOpen = $state(false);
  
  let selectedComponentType = $state<CfgType | "">("");
  let loading = $state(false);
  let saving = $state(false);
  let hasChanges = $state(false);

  // Config file management
  let configFiles = $state<string[]>([]);
  let selectedConfigFile = $state<string>("");
  let defaultConfigConfirmOpen = $state(false);
  let configNeedsRestart = $state(false);
  let saveAsDialogOpen = $state(false);
  let saveAsFilename = $state("");
  let loadingConfigFiles = false;

  $effect(() => {
    hasChanges = controller.hasChanges();
  });

  $effect(() => {
    if (ui.activePanel() === 'settings' && connection.isConnected()) {
      void loadConfigFiles();
    }
  });

  // Clean up subscription when component is destroyed
  onDestroy(() => {
  });

  const configSections: { id: CfgType; name: string; icon: string }[] = [
    CfgType.ETHERNET,
    CfgType.ETHERCAT,
    CfgType.AXIS,
    CfgType.GROUP,
    CfgType.CAMERA,
    CfgType.CONVEYOR,
    CfgType.CONTAINER,
    CfgType.PART,
    CfgType.CYCLE
  ].map((type) => {
    const meta = getEntityMetadata(type);
    return {
      id: type,
      name: meta?.plural ?? type,
      icon: meta?.icon ?? '⚙️'
    };
  });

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
        await loadConfigFiles();
        selectedConfigFile = controller.currentConfigFile() || '';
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

  function createNewItem(type: CfgType) {
    switch (type) {
      case CfgType.AXIS: return controller.createNewAxis();
      case CfgType.CAMERA: return controller.createNewCamera();
      case CfgType.CONVEYOR: return controller.createNewConveyor();
      case CfgType.CONTAINER: return controller.createNewContainer();
      case CfgType.PART: return controller.createNewPart();
      case CfgType.CYCLE: return controller.createNewCycle();
      case CfgType.GROUP: return controller.createNewGroup();
      default: return {};
    }
  }

  function openConfigDialog(type: CfgType) {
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
    if (loadingConfigFiles || !connection.isConnected()) return;
    loadingConfigFiles = true;
    if (DEBUG) logger.debug('Settings: loading config files');
    try {
      await controller.listConfigFiles();
      configFiles = controller.availableConfigFiles();
      if (!configNeedsRestart) {
        selectedConfigFile = controller.currentConfigFile() || selectedConfigFile;
      }
      if (DEBUG) logger.debug('Settings: config files loaded', { count: configFiles.length });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      logger.error('Settings: failed to load config files', { error: msg, detail: e });
    } finally {
      loadingConfigFiles = false;
    }
  }

  // Handle config file selection from dropdown
  async function handleConfigFileSelect(value: string | undefined) {
    if (value && value !== "") {
      selectedConfigFile = value;
      if (DEBUG) logger.debug('Settings: config file selected', { file: value });
      if (value === controller.currentConfigFile()) {
        configNeedsRestart = false;
        return;
      }
      try {
        await readConfigurationFile(value);
        defaultConfigConfirmOpen = true;
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        toast.error(`Unable to read ${value}: ${message}`);
        selectedConfigFile = controller.currentConfigFile() || '';
      }
    }
  }

  function deferConfigRestart() {
    configNeedsRestart = true;
    defaultConfigConfirmOpen = false;
  }

  async function loadAndRestart() {
    if (!selectedConfigFile) return;
    loading = true;
    try {
      const activatedConfig = await activateConfigurationFile(selectedConfigFile);
      const loadedFileName = activatedConfig.fileName || selectedConfigFile;
      // Pause telemetry while the backend restarts because its timestamps may
      // restart from zero. Clear the old snapshot and accept fresh status after.
      const reset = await (async () => {
        const resumeStatusTracking = pauseStatusTrackingForRestart();
        try {
          return await systemService.resetController();
        } finally {
          resumeStatusTracking();
        }
      })();
      if (!reset.success) throw new Error(reset.error || 'Controller reset failed');

      await connection.checkConnection();
      if (!connection.isConnected()) {
        throw new Error(connection.connectionError() || 'Could not reconnect after controller reset');
      }

      await controller.loadFromServer(loadedFileName);
      const network = await systemService.initNetwork();
      if (!network.success) throw new Error(network.error || 'Network initialization failed');
      const operational = await systemService.requestOperational();
      if (!operational.success) throw new Error(operational.error || 'Could not enter operational mode');
      const axes = await systemService.initAxes();
      if (!axes.success) throw new Error(axes.error || 'Axis initialization failed');
      startInitialPositionTracking();

      selectedConfigFile = controller.currentConfigFile() || selectedConfigFile;
      configNeedsRestart = false;
      defaultConfigConfirmOpen = false;
      await loadConfigFiles();
      toast.success(`Loaded ${selectedConfigFile}`);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      logger.error('Settings: failed to load and restart with configuration', { error: message, detail: e });
      configNeedsRestart = true;
      toast.error(`Configuration is selected but the controller did not finish restarting: ${message}`);
    } finally {
      loading = false;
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
    if (/[\\/]/.test(filename)) {
      toast.error('Enter a filename only, without folders');
      return;
    }
    const lowercaseFilename = filename.toLowerCase();
    if (!lowercaseFilename.endsWith('.yml') && !lowercaseFilename.endsWith('.yaml')) {
      filename = filename + '.yml';
    }

    saving = true;
    if (DEBUG) logger.debug('Settings: saving config as new file', { filename });
    try {
      await controller.listConfigFiles();
      configFiles = controller.availableConfigFiles();
      if (configFiles.some((existing) => existing.toLowerCase() === filename.toLowerCase())) {
        toast.error(`A configuration named ${filename} already exists`);
        return;
      }

      await controller.writeToServer(filename);
      hasChanges = false;
      selectedConfigFile = filename;
      configNeedsRestart = false;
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
      <legend class="-ml-1 px-1 text-sm font-medium text-heading">Configuration
        {#if hasChanges}  
          <span class="ml-1 cursor-help" title="Unsaved configuration changes">⚠️</span>
        {/if}
      </legend>

      <!-- Server Operations -->
      <div class="grid gap-4 mb-4">
        <!-- Load Config: Dropdown -->
        <div class="flex flex-col gap-2">
          <div class="flex items-center gap-2">
            <Label for="config-file-select">Open Config File</Label>
            {#if configNeedsRestart}
              <Tooltip.Provider>
                <Tooltip.Root>
                  <Tooltip.Trigger
                    type="button"
                    class="inline-flex size-5 items-center justify-center rounded-full text-amber-500 hover:bg-amber-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Configuration needs restart"
                  >
                    <span aria-hidden="true">⚠</span>
                  </Tooltip.Trigger>
                  <Tooltip.Content side="top" sideOffset={5}>
                    This config has not been implemented yet. Restart the controller to apply it.
                  </Tooltip.Content>
                </Tooltip.Root>
              </Tooltip.Provider>
            {/if}
          </div>
          <Select.Root
            type="single"
            onValueChange={(v) => handleConfigFileSelect(v)}
            disabled={!connection.isConnected() || configFiles.length === 0}
          >
            <Select.Trigger id="config-file-select" class="w-full">
              <FolderOpen class="mr-2 size-4 shrink-0" />
              {#if selectedConfigFile}
                <span>{selectedConfigFile}</span>
              {:else}
                Open config file...
              {/if}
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
            variant="outline"
            size="sm"
            onclick={writeToServer}
            disabled={loading || saving || !hasChanges || !connection.isConnected()}
          >
            <Save class="mr-2 size-4" />
            {saving ? "Saving..." : "Save"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onclick={() => saveAsDialogOpen = true}
            disabled={loading || saving || !connection.isConnected()}
          >
            <FilePlus2 class="mr-2 size-4" />
            Save As
          </Button>
          <Button
            variant="destructive"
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
  {#if selectedComponentType}
    {@const activeSection = configSections.find((s) => s.id === selectedComponentType)}
    <ConfigManager
      store={controller}
      title={`${activeSection ? activeSection.name : selectedComponentType} Configuration`}
      description={`Configure ${activeSection ? activeSection.name.toLowerCase() : selectedComponentType} settings`}
      itemType={selectedComponentType}
      createNewItem={createNewItem}
      bind:open={configDialogOpen}
    />
  {/if}

  <!-- Default Config Confirmation Dialog -->
  <Dialog.Root bind:open={defaultConfigConfirmOpen}>
    <Dialog.Content>
      <Dialog.Header>
        <Dialog.Title>Restart Controller to Load Configuration?</Dialog.Title>
        <Dialog.Description>
          Load {selectedConfigFile} and restart the controller now? The current controller configuration will remain active until it restarts.
        </Dialog.Description>
      </Dialog.Header>
      <Dialog.Footer>
        <Button variant="outline" onclick={deferConfigRestart} disabled={loading}>
          No, later
        </Button>
        <Button onclick={loadAndRestart} disabled={loading}>
          {loading ? 'Restarting...' : 'Yes, restart now'}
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
          Enter a new filename to save the configuration in config_files/. Existing filenames cannot be reused.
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
