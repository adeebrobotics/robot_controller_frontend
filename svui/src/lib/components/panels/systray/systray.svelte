<script lang="ts">
  import { Tabs, TabsList, TabsTrigger, TabsContent } from "$lib/components/ui/tabs";
  import LogPanel from "./log-panel.svelte";
  import ConsolePanel from "./console-panel.svelte";
  import { onMount } from 'svelte';
  import { registerVoiceAppControls } from '$lib/services/voice-app-controls';
  
  // Tab state using Svelte 5 runes
  let activeTab = $state("syslog"); // Default to syslog tab
  
  // Track tab switch events for analytics or state persistence if needed
  function handleTabChange(value: string) {
    activeTab = value;
    // Could add additional logic here if needed
  }

  onMount(() => registerVoiceAppControls({
    console_open: () => { activeTab = 'console'; },
    logs_open: () => { activeTab = 'syslog'; },
  }));
</script>

<div class="bg-background border rounded-md flex flex-col overflow-hidden h-full">
  <Tabs value={activeTab} onValueChange={handleTabChange} class="h-full flex flex-col">
    <div class="border-b px-2">
      <TabsList>
        <TabsTrigger value="syslog">System Logs</TabsTrigger>
        <TabsTrigger value="console">Console</TabsTrigger>
      </TabsList>
    </div>
    
    <div class="flex-1 overflow-hidden">
      <TabsContent value="syslog" class="h-full">
        <LogPanel />
      </TabsContent>
      
      <TabsContent value="console" class="h-full">
        <ConsolePanel />
      </TabsContent>
    </div>
  </Tabs>
</div>
