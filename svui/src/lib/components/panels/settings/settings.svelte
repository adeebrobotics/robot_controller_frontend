<script lang="ts">
  import { Switch } from "$lib/components/ui/switch";
  import { Label } from "$lib/components/ui/label";
  import { Input } from "$lib/components/ui/input";
  import { Button } from "$lib/components/ui/button";
  import { Separator } from "$lib/components/ui/separator";
  import { controller } from "$lib/stores/controller";
  import { systemService } from "$lib/services/system.service";
  import ConfigDialogManager from "$lib/components/config_dialogs/ConfigDialogManager.svelte";
  import { logger } from "$lib/logger";
  import { initServer, getServerInstance } from "$lib/api/server-init";
  import { serverStore, isSimulationModeActive } from "$lib/stores/server";
  import { onMount, onDestroy } from "svelte";
  import { get } from "svelte/store";
  
  let serverAddress = "localhost";
  let serverPort = "5000";
  let isConnected = false;
  let configDialogOpen = false;
  let selectedComponentType = "";
  let connectionError = "";
  let loading = false;
  let saving = false;
  let serverStatus = { connected: false, error: undefined } as { connected: boolean; error: string | undefined };
  let hasChanges = false;

  // Subscribe to the controller store to update hasChanges when controller data changes
  const unsubscribeController = controller.subscribe(() => {
    // Update hasChanges state whenever the controller store changes
    hasChanges = controller.hasChanges();
  });

  // Clean up subscription when component is destroyed
  onDestroy(() => {
    unsubscribeController();
  });

  const configSections = [
    { id: "ethercat", name: "Ethercat", icon: "⚡" },
    { id: "axis", name: "Axes", icon: "↔️" },
    { id: "group", name: "Groups", icon: "🤖" },
    { id: "camera", name: "Cameras", icon: "📷" },
    { id: "conveyor", name: "Conveyors", icon: "➡️" },
    { id: "part", name: "Parts", icon: "📦" }
  ];

  // Initialize from server store on mount
  onMount(async () => {
    isConnected = $serverStore.isConnected;
    
    // Initialize server address and port from current settings if connected
    if (isConnected) {
      try {
        const server = getServerInstance();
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
    if (!isConnected) {
      connectionError = "";
      try {
        // Mark connection as initiated
        serverStore.setConnectionInitiated(serverAddress, serverPort);
        
        // Initialize server with the provided configuration
        const serverUrl = `http://${serverAddress}:${serverPort}`;
        initServer({
          baseUrl: serverUrl,
          timeout: 5000,
          simulationMode: get(isSimulationModeActive)
        });
        
        // Initialize the network connection
        const server = getServerInstance();
        const networkInit = await server.initNetwork();
        
        if (!networkInit.success) {
          throw new Error(`Network initialization failed: ${networkInit.error || 'Unknown error'}`);
        }
        
        logger.debug('Network initialized successfully');
        
        // Test API call to get the version
        const version = await systemService.getSoftwareVersion();
        logger.debug(`Checking server connection...${version.data}`);
        
        if (version.success && version.data) {
          logger.debug('Connected to server', { version: version.data });
          isConnected = true;
          
          // Update server store
          await serverStore.checkConnection();
          await updateStatus();
        } else {
          throw new Error(`Version check failed: ${version.error || 'Unknown error'}`);
        }
      } catch (error) {
        connectionError = error instanceof Error ? error.message : 'Failed to connect';
        logger.error('Connection failed:', error);
        console.error('Failed to connect:', error);
      }
    } else {
      isConnected = false;
      logger.debug('Disconnected from server');
      
      // Reset server store
      serverStore.reset();
    }
  }

  function toggleSimulationMode(checked: boolean) {
    // Update the simulation mode in the server store
    serverStore.setSimulationMode(checked);
    
    // If we're connected, we need to reinitialize the server
    if (isConnected) {
      // Disconnect first
      isConnected = false;
      serverStore.reset();
    }
  }

  function handleConfigSection(section: {id: string; name: string; icon: string}) {
    selectedComponentType = section.id;
    configDialogOpen = true;
    // Make sure we have the current status when opening a dialog
    updateStatus();
  }

  function handleConfigClose() {
    configDialogOpen = false;
    // Update status to reflect any changes made in the configuration dialog
    updateStatus();
  }

  // Server operations
  async function loadFromServer() {
    loading = true;
    try {
      await controller.loadFromServer();
      logger.info("Configuration loaded from server");
    } catch (error) {
      logger.error("Failed to load configuration:", error);
      connectionError = error instanceof Error ? error.message : String(error);
    } finally {
      loading = false;
      await updateStatus();
    }
  }

  async function writeToServer() {
    saving = true;
    try {
      await controller.writeToServer();
      logger.info("Configuration saved to server");
    } catch (error) {
      logger.error("Failed to save configuration:", error);
      connectionError = error instanceof Error ? error.message : String(error);
    } finally {
      saving = false;
      await updateStatus();
    }
  }

  function resetConfig() {
    controller.resetConfig();
    logger.info("Configuration reset to server state");
    updateStatus();
  }

  async function updateStatus() {
    const status = await controller.checkConnection();
    serverStatus = {
      connected: status.connected,
      error: status.error || undefined
    };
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
          checked={$isSimulationModeActive}
          onCheckedChange={toggleSimulationMode}
        />
      </div>

      <Separator class="my-2" />

      <!-- Server Connection -->
      {#if !$isSimulationModeActive}
        <div class="grid gap-4">
          <div class="flex items-end gap-4">
            <div class="grid gap-2 flex-1">
              <Label for="server-address">Server Address</Label>
              <Input
                id="server-address"
                bind:value={serverAddress}
                placeholder="localhost"
                disabled={isConnected}
              />
            </div>
            <div class="grid gap-2">
              <Label for="server-port">Port</Label>
              <Input
                id="server-port"
                bind:value={serverPort}
                placeholder="5000"
                disabled={isConnected}
                class="w-24"
              />
            </div>
          </div>
          {#if connectionError}
            <div class="text-sm text-red-500">{connectionError}</div>
          {/if}
          <Button
            variant={isConnected ? "destructive" : "default"}
            on:click={toggleConnection}
          >
            {isConnected ? "Disconnect" : "Connect"}
          </Button>
        </div>
      {/if}
    </fieldset>

    <!-- Config Sections -->
    <fieldset class="grid gap-6 rounded-lg border p-4">
      <legend class="-ml-1 px-1 text-sm font-medium">Configuration 
        <!-- Add an emoticon to show if there are changes -->
        {#if hasChanges}  
          <span class="ml-1 cursor-help" title="Unsaved configuration changes">⚠️</span>
        {/if}
      </legend>

      <!-- Server Operations -->
      <div class="flex items-center gap-4 mb-4">
        <div class="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            on:click={loadFromServer}
            disabled={loading || saving || !isConnected}
          >
            {loading ? "Loading..." : "Load Config"}
          </Button>
          <Button
            variant="default"
            size="sm"
            on:click={writeToServer}
            disabled={loading || saving || !hasChanges || !isConnected}
          >
            {saving ? "Saving..." : "Save Config"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            on:click={resetConfig}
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
            on:click={() => handleConfigSection(section)}
            disabled={!isConnected && !$isSimulationModeActive}
          >
            <span>{section.icon}</span>
            <span>{section.name}</span>
          </Button>
        {/each}
      </div>
    </fieldset>
  </form>
  
  <!-- Config Dialog Manager -->
  <ConfigDialogManager
    bind:open={configDialogOpen}
    bind:selectedComponentType
    on:close={handleConfigClose}
  />
</div>
