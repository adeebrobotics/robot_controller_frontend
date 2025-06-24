<script lang="ts">
  import { systemStore, isSimulationMode, isConnected, hasValidConnection, isNetworkReady } from '$lib/stores/system';
  import { motionService } from '$lib/services/motion.service';
  import { simulationService } from '$lib/services/simulation.service';
  import { logger } from '$lib/utils/logger';
  import { getServerInstance } from '$lib/api/server';
  import { Button } from '$lib/components/ui/button';
  import { Switch } from '$lib/components/ui/switch';
  import { Badge } from '$lib/components/ui/badge';
  import { Accordion } from '$lib/components/ui/accordion';
  import { Alert, AlertTitle, AlertDescription } from '$lib/components/ui/alert';
  import { AlertCircle } from '@lucide/svelte';
  import { Input } from '$lib/components/ui/input';
  import { Label } from '$lib/components/ui/label';
  import { Textarea } from '$lib/components/ui/textarea';
  import { Separator } from '$lib/components/ui/separator';
  import { controller } from "$lib/stores/controller";
  import { systemService } from "$lib/services/system.service";
  import ConfigDialogManager from "$lib/components/config_dialogs/ConfigDialogManager.svelte";
  import { initServer } from "$lib/api/server";
  import { onMount, onDestroy } from "svelte";
  import { get } from "svelte/store";

  let accordionValues = $state<string[]>([]);
  
  // Local reactive state variables
  let connectionError = $state("");
  let serverAddress = $state($systemStore.serverAddress);
  let serverPort = $state($systemStore.serverPort);
  let configDialogOpen = $state(false);
  let selectedComponentType = $state("");
  let loading = $state(false);
  let saving = $state(false);
  let serverStatus = $state({ connected: false, error: undefined as string | undefined });
  let hasChanges = $state(false);

  // Subscribe to the controller store to update hasChanges when controller data changes
  const unsubscribeController = controller.subscribe(() => {
    hasChanges = true;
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

  // Initialize from system store on mount
  onMount(async () => {
    // Initialize server address and port from current settings if connected
    if ($systemStore.isConnected) {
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
    if (!$systemStore.isConnected) {
      connectionError = "";
      try {
        // Mark connection as initiated
        systemStore.setConnectionDetails(serverAddress, serverPort);
        
        // Initialize server with the provided configuration
        const serverUrl = `http://${serverAddress}:${serverPort}`;
        initServer({
          baseUrl: serverUrl,
          timeout: 5000,
          simulationMode: $systemStore.isSimulationMode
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
          // Update system store to mark as connected
          systemStore.update(state => ({
            ...state,
            isConnected: true
          }));
          
          // Update system store
          await systemStore.checkConnection();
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
      // Update system store to mark as disconnected
      systemStore.update(state => ({
        ...state,
        isConnected: false
      }));
      logger.debug('Disconnected from server');
      
      // Reset system store
      systemStore.reset();
    }
  }

  function toggleSimulationMode(checked: boolean) {
    // Update the simulation mode in the system store
    systemStore.setSimulationMode(checked);
    
    // If we're connected, we need to reinitialize the server
    if ($systemStore.isConnected) {
      // Disconnect first by resetting the system store
      systemStore.reset();
    }
  }

  function openConfigDialog(type: string) {
    selectedComponentType = type;
    configDialogOpen = true;
  }

  function closeConfigDialog() {
    configDialogOpen = false;
  }

  // Server operations
  async function loadFromServer() {
    loading = true;
    try {
      await controller.loadFromServer();
      hasChanges = false;
      toast.success("Configuration loaded successfully");
    } catch (e) {
      toast.error(`Failed to load configuration: ${e.message}`);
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
      toast.error(`Failed to save configuration: ${e.message}`);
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
          checked={$systemStore.isSimulationMode}
          onCheckedChange={toggleSimulationMode}
        />
      </div>

      <Separator class="my-2" />

      <!-- Server Connection -->
      {#if !$systemStore.isSimulationMode}
        <div class="grid gap-4">
          <div class="flex items-end gap-4">
            <div class="grid gap-2 flex-1">
              <Input 
                id="server-address"
                bind:value={serverAddress}
                placeholder="localhost"
                disabled={$systemStore.isConnected}
              />
            </div>
            <div class="grid gap-2">
              <Input 
                id="server-port"
                bind:value={serverPort}
                placeholder="5000"
                disabled={$systemStore.isConnected}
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
            {$systemStore.isConnected ? "Disconnect" : "Connect"}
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
          <Badge variant={$systemStore.isConnected ? "default" : "outline"}>
            {$systemStore.isConnected ? "Connected" : "Disconnected"}
          </Badge>
          {#if $systemStore.isConnected && !$systemStore.connectionError}
            <Badge variant="outline" class="bg-green-50">
              Ready
            </Badge>
          {/if}
          <Button
            variant="default"
            size="sm"
            onclick={loadFromServer}
            disabled={loading || saving || !$systemStore.isConnected}
          >
            {loading ? "Loading..." : "Load Config"}
          </Button>
          <Button
            variant="default"
            size="sm"
            onclick={writeToServer}
            disabled={loading || saving || !hasChanges || !$systemStore.isConnected}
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
            disabled={!isConnected && !$systemStore.isSimulationMode}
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
