<script lang="ts">
  import CustomConfigDialog from "./CustomConfigDialog.svelte";
  // import EthercatConfig from "./EthercatConfig.svelte";
  import AxesConfig from "./AxesConfig.svelte";
  import GroupsConfig from "./GroupsConfig.svelte";
  import CamerasConfig from "./CamerasConfig.svelte";
  import ConveyorsConfig from "./ConveyorsConfig.svelte";
  import PartsConfig from "./PartsConfig.svelte";
  import * as Dialog from "$lib/components/ui/dialog";
  
  export let open = false;
  export let selectedComponentType = "";
  
  // Add state for selected item configuration
  let selectedItemId: number | null = null;
  
  $: title = getTitle(selectedComponentType);
  $: description = getDescription(selectedComponentType);
  
  function getTitle(type: string): string {
    const titles = {
      ethercat: "EtherCAT Configuration",
      axis: "Axes Configuration",
      group: "Groups Configuration",
      camera: "Cameras Configuration",
      conveyor: "Conveyors Configuration",
      part: "Parts Configuration"
    };
    return titles[type] || "Configuration";
  }
  
  function getDescription(type: string): string {
    const descriptions = {
      ethercat: "Configure EtherCAT network settings and parameters",
      axis: "Manage robot axes and their properties",
      group: "Configure axis groups and kinematics",
      camera: "Set up vision system cameras",
      conveyor: "Configure conveyor belts and tracking",
      part: "Manage part definitions and properties"
    };
    return descriptions[type] || "Configure system components";
  }

  // Handle selecting an item for configuration
  function selectItem(id: number): void {
    selectedItemId = id;
  }

  // Return to list view
  function returnToList(): void {
    selectedItemId = null;
  }
</script>

<CustomConfigDialog bind:open title={title} description={description}>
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
