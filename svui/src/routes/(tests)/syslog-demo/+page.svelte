<script lang="ts">
  import { syslogLogger } from "$lib/utils/syslog-logger";
  import { syslog } from "$lib/services/syslog.service";
  import { logger } from "$lib/utils/logger";
  import { Button } from "$lib/components/ui/button";
  import { onMount } from "svelte";
  import type { SyslogMessage } from "$lib/types/syslog.types";
  
  // Enable syslog integration for the console logger
  logger.enableSyslog(true, 'ui');
  
  // Demo functions to add different types of messages
  function addInfoMessage() {
    syslogLogger.info("This is an info message from syslogLogger");
  }
  
  function addWarningMessage() {
    syslogLogger.warning("This is a warning message from syslogLogger");
  }
  
  function addErrorMessage() {
    syslogLogger.error("This is an error message from syslogLogger");
  }
  
  function addSuccessMessage() {
    syslog.log("success", "This is a success message directly from syslog service", "ui");
  }
  
  function addConsoleLoggerMessage() {
    logger.info("This is a message from the console logger with syslog integration");
  }
  
  function clearSyslog() {
    syslog.clear();
  }
  
  let messages: SyslogMessage[] = [];
  
  onMount(() => {
    // Subscribe to the syslog messages store
    const unsubscribe = syslog.messages.subscribe(value => {
      messages = value;
    });
    
    return unsubscribe;
  });
</script>

<div class="container mx-auto p-4">
  <h1 class="text-2xl font-bold mb-4">Syslog Demo</h1>
  
  <div class="flex flex-wrap gap-2 mb-4">
    <Button onclick={addInfoMessage}>Add Info</Button>
    <Button onclick={addWarningMessage}>Add Warning</Button>
    <Button onclick={addErrorMessage}>Add Error</Button>
    <Button onclick={addSuccessMessage}>Add Success</Button>
    <Button onclick={addConsoleLoggerMessage}>Console Logger</Button>
    <Button variant="destructive" onclick={clearSyslog}>Clear</Button>
  </div>
  
  <div class="border rounded-md p-4 bg-gray-50 h-96 overflow-y-auto">
    <h2 class="text-lg font-semibold mb-2">Syslog Messages</h2>
    {#if messages.length === 0}
      <p class="text-gray-500">No messages</p>
    {:else}
      <div class="space-y-1">
        {#each messages as msg (msg.id)}
          <div class="p-2 rounded" 
               class:bg-blue-100={msg.type === 'info'}
               class:bg-yellow-100={msg.type === 'warning'}
               class:bg-red-100={msg.type === 'error'}
               class:bg-green-100={msg.type === 'success'}>
            <span class="text-xs text-gray-500">[{new Date(msg.time).toLocaleTimeString()}]</span>
            <span class="font-semibold mx-1">[{msg.source}]</span>
            <span>{msg.message}</span>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>
