<script lang="ts">
  import CustomConfigDialog from "./CustomConfigDialog.svelte";
  import EthercatConfig from "./EthercatConfig.svelte";
  import AxesConfig from "./AxesConfig.svelte";
  import GroupsConfig from "./GroupsConfig.svelte";
  import CamerasConfig from "./CamerasConfig.svelte";
  import ConveyorsConfig from "./ConveyorsConfig.svelte";
  import PartsConfig from "./PartsConfig.svelte";
  import * as Dialog from "$lib/components/ui/dialog";
  import { Button } from "$lib/components/ui/button";
  
  export let open = false;
  export let selectedComponentType = "";
  
  // Add state for selected item configuration
  let selectedItemId: string | number | null = null;
  
  // Keep track of selected component name
  let selectedComponentName: string = "";
  
  // Calculate title based on selection state
  $: title = selectedItemId !== null && selectedComponentName
    ? `${selectedComponentName} Configuration`
    : getTitle(selectedComponentType);
    
  $: description = selectedItemId !== null 
    ? "" 
    : getDescription(selectedComponentType);
  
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
  function selectItem(id: string | number, name: string): void {
    selectedItemId = id;
    selectedComponentName = name;
  }

  // Return to list view
  function returnToList(): void {
    selectedItemId = null;
    selectedComponentName = "";
  }

  // Reset selectedItemId when dialog is closed
  $: if (!open) {
    selectedItemId = null;
    selectedComponentName = "";
  }
</script>

<CustomConfigDialog bind:open title={title} description={description}>
  <svelte:fragment slot="content">
    {#if selectedComponentType === "ethercat"}
      <EthercatConfig />
    {:else if selectedComponentType === "axis"}
      <AxesConfig
        selectedItemId={selectedItemId as number | null}
        on:selectItem={(e) => selectItem(e.detail.id, e.detail.name)}
        on:returnToList={returnToList}
      />
    {:else if selectedComponentType === "group"}
      <GroupsConfig
        selectedItemId={selectedItemId as number | null}
        on:selectItem={(e) => selectItem(e.detail.id, e.detail.name)}
        on:returnToList={returnToList}
      />
    {:else if selectedComponentType === "camera"}
      <CamerasConfig
        selectedItemId={selectedItemId as string | null}
        on:selectItem={(e) => selectItem(e.detail.id, e.detail.name)}
        on:returnToList={returnToList}
      />
    {:else if selectedComponentType === "conveyor"}
      <ConveyorsConfig
        selectedItemId={selectedItemId as number | null}
        on:selectItem={(e) => selectItem(e.detail.id, e.detail.name)}
        on:returnToList={returnToList}
      />
    {:else if selectedComponentType === "part"}
      <PartsConfig
        selectedItemId={selectedItemId as number | null}
        on:selectItem={(e) => selectItem(e.detail.id, e.detail.name)}
        on:returnToList={returnToList}
      />
    {:else}
      <div class="py-4 text-center text-muted-foreground">
        Select a configuration section to begin
      </div>
    {/if}
  </svelte:fragment>
</CustomConfigDialog>
