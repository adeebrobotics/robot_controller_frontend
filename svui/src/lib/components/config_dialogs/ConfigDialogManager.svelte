<script lang="ts">
  import CustomConfigDialog from "./CustomConfigDialog.svelte";
  // import EthercatConfig from "./EthercatConfig.svelte";
  import AxesConfig from "./AxesConfig.svelte";
  import GroupsConfig from "./GroupsConfig.svelte";
  import CamerasConfig from "./CamerasConfig.svelte";
  import ConveyorsConfig from "./ConveyorsConfig.svelte";
  import PartsConfig from "./PartsConfig.svelte";
  import * as Dialog from "$lib/components/ui/dialog";
  import { Button } from "$lib/components/ui/button";
  import ServerStatusIndicator from "./shared/ServerStatusIndicator.svelte";
  import { controller } from "$lib/stores/controller";
  import { onMount } from "svelte";
  import { getConfigSource, type ConfigError } from "$lib/api/config";
  
  export let open = false;
  export let selectedComponentType = "";
  
  // Add state for selected item configuration
  let selectedItemId: number | null = null;
  let loading = false;
  let saving = false;
  let serverStatus = { connected: false, error: undefined as string | undefined };
  let hasChanges = false;
  
  $: title = getTitle(selectedComponentType);
  $: description = getDescription(selectedComponentType);
  
  const titles = {
    ethercat: "EtherCAT Configuration",
    axis: "Axes Configuration",
    group: "Groups Configuration",
    camera: "Cameras Configuration",
    conveyor: "Conveyors Configuration",
    part: "Parts Configuration"
  } as const;

  const descriptions = {
    ethercat: "Configure EtherCAT network settings and parameters",
    axis: "Manage robot axes and their properties",
    group: "Configure axis groups and kinematics",
    camera: "Set up vision system cameras",
    conveyor: "Configure conveyor belts and tracking",
    part: "Manage part definitions and properties"
  } as const;
  
  function getTitle(type: string): string {
    return titles[type as keyof typeof titles] || "Configuration";
  }
  
  function getDescription(type: string): string {
    return descriptions[type as keyof typeof descriptions] || "Configure system components";
  }

  // Handle selecting an item for configuration
  function selectItem(id: number): void {
    selectedItemId = id;
  }

  // Return to list view
  function returnToList(): void {
    selectedItemId = null;
  }

  // Server operations
  async function loadFromServer() {
    loading = true;
    try {
      await controller.loadFromServer();
      showToast({ type: "success", message: "Configuration loaded from server" });
    } catch (error) {
      showToast({
        type: "error",
        message: "Failed to load configuration",
        description: error instanceof Error ? error.message : String(error)
      });
    } finally {
      loading = false;
      updateStatus();
    }
  }

  async function writeToServer() {
    saving = true;
    try {
      await controller.writeToServer();
      showToast({ type: "success", message: "Configuration saved to server" });
    } catch (error) {
      showToast({
        type: "error",
        message: "Failed to save configuration",
        description: error instanceof Error ? error.message : String(error)
      });
    } finally {
      saving = false;
      updateStatus();
    }
  }

  async function updateStatus() {
    const status = await controller.checkConnection();
    serverStatus = {
      connected: status.connected,
      error: status.error
    };
    hasChanges = controller.hasChanges();
  }

  // Simple toast implementation since we don't have svelte-sonner
  function showToast(options: { type: "success" | "error"; message: string; description?: string }) {
    const { type, message, description } = options;
    console.log(`[${type}] ${message}${description ? `: ${description}` : ""}`);
  }

  onMount(async () => {
    await updateStatus();
  });
</script>

<CustomConfigDialog bind:open title={title} description={description}>
  <svelte:fragment slot="header-content">
    <div class="flex items-center gap-4">
      <ServerStatusIndicator
        connected={serverStatus.connected}
        source={getConfigSource()}
        error={serverStatus.error}
      />
      <div class="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          on:click={loadFromServer}
          disabled={loading || saving}
        >
          {loading ? "Loading..." : "Load"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          on:click={writeToServer}
          disabled={loading || saving || !hasChanges}
        >
          {saving ? "Saving..." : "Save"}
        </Button>
      </div>
    </div>
  </svelte:fragment>

  <svelte:fragment slot="content">
    {#if selectedComponentType === "ethercat"}
      <!-- <EthercatConfig /> -->
    {:else if selectedComponentType === "axis"}
      <AxesConfig
        {selectedItemId}
        on:selectItem={(e) => selectItem(e.detail.id)}
        on:returnToList={returnToList}
      />
    {:else if selectedComponentType === "group"}
      <GroupsConfig />
    {:else if selectedComponentType === "camera"}
      <CamerasConfig />
    {:else if selectedComponentType === "conveyor"}
      <ConveyorsConfig />
    {:else if selectedComponentType === "part"}
      <PartsConfig />
    {:else}
      <div class="py-4 text-center text-muted-foreground">
        Select a configuration section to begin
      </div>
    {/if}
  </svelte:fragment>
</CustomConfigDialog>

<style>
  /* Add any custom styles here */
</style>
