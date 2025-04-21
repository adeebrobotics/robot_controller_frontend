<script lang="ts">
  import { Switch } from "$lib/components/ui/switch";
  import { Label } from "$lib/components/ui/label";
  import { Input } from "$lib/components/ui/input";
  import { Button } from "$lib/components/ui/button";
  import { Separator } from "$lib/components/ui/separator";
  import { controller } from "$lib/stores/controller";
  import { systemService } from "$lib/services/system.service";
  import * as Dialog from "$lib/components/ui/dialog";
  import ConfigDialogManager from "$lib/components/config_dialogs/ConfigDialogManager.svelte";
  import type { Controller } from "$lib/types/controller.types";
  import { logger } from "$lib/logger";

  let simulationMode = true;
  let serverAddress = "localhost";
  let serverPort = "5000";
  let isConnected = false;
  let configDialogOpen = false;
  let selectedComponentType = "";

  const configSections = [
    { id: "ethercat", name: "Ethercat", icon: "⚡" },
    { id: "axis", name: "Axes", icon: "↔️" },
    { id: "group", name: "Groups", icon: "🤖" },
    { id: "camera", name: "Cameras", icon: "📷" },
    { id: "conveyor", name: "Conveyors", icon: "➡️" },
    { id: "part", name: "Parts", icon: "📦" }
  ];

  async function toggleConnection() {
    if (!isConnected) {
      try {
        const version = await systemService.getSoftwareVersion();
        logger.debug(`Checking server connection...${version.data}`);
        if (version.success && version.data) {
          logger.debug('Connected to server', { version: version.data });
          isConnected = true;
        }
        // TODO: Implement connection with config loading later
        // const config = await systemService.getConfiguration();
        // if (config.success && config.data) {
        //   controller.set(config.data as Controller);
        //   isConnected = true;
        // }
      } catch (error) {
        console.error('Failed to connect:', error);
      }
    } else {
      isConnected = false;
    }
  }

  function handleConfigSection(section) {
    selectedComponentType = section.id;
    configDialogOpen = true;
  }

  function handleConfigClose() {
    configDialogOpen = false;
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
          checked={simulationMode}
          onCheckedChange={(checked) => simulationMode = checked}
        />
      </div>

      <Separator class="my-2" />

      <!-- Server Connection -->
      {#if !simulationMode}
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
      <legend class="-ml-1 px-1 text-sm font-medium">Configuration</legend>
      <div class="grid grid-cols-1 gap-4">
        {#each configSections as section}
          <Button
            variant="outline"
            class="justify-start gap-2"
            on:click={() => handleConfigSection(section)}
            disabled={!isConnected && !simulationMode}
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
    bind:selectedComponentType={selectedComponentType} 
  />
</div>
