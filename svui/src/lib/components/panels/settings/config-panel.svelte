<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import * as Card from "$lib/components/ui/card";
  import ConfigManager from "$lib/components/config_dialogs/config-manager.svelte";
  
  let configDialogOpen = false;
  let selectedComponentType = "";
  
  function openConfigDialog(componentType: string) {
    selectedComponentType = componentType;
    configDialogOpen = true;
  }
  
  function handleConfigClose() {
    configDialogOpen = false;
  }
  
  // Configuration categories
  const configCategories = [
    { id: "axis", name: "Axes", description: "Configure robot axes and motors" },
    { id: "camera", name: "Cameras", description: "Configure vision cameras" },
    { id: "conveyor", name: "Conveyors", description: "Configure conveyor belts" },
    { id: "group", name: "Groups", description: "Configure robot groups" },
    { id: "part", name: "Parts", description: "Configure robot parts and components" }
  ];
</script>

<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
  {#each configCategories as category}
    <Card.Root class="hover:shadow-md transition-shadow">
      <Card.Header>
        <Card.Title>{category.name}</Card.Title>
        <Card.Description>{category.description}</Card.Description>
      </Card.Header>
      <Card.Content>
        <Button variant="outline" class="w-full" on:click={() => openConfigDialog(category.id)}>
          Configure {category.name}
        </Button>
      </Card.Content>
    </Card.Root>
  {/each}
</div>

<ConfigManager 
  open={configDialogOpen} 
  componentType={selectedComponentType}
  onClose={handleConfigClose}
/>
