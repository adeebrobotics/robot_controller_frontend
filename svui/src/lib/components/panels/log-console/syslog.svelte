<script lang="ts">
  import { syslog } from "$lib/services/syslog.service";
  import type { SyslogMessage } from "$lib/types/syslog.types";
  import { Button } from "$lib/components/ui/button";
  import { onMount } from "svelte";
  
  // State using Svelte 5 runes
  let messages = $state<SyslogMessage[]>([]);
  
  // Clear all messages
  function clearMessages() {
    syslog.clear();
  }
  
  // Format the timestamp
  function formatTime(date: Date): string {
    return new Date(date).toLocaleTimeString();
  }
  
  // Get styling classes based on message type
  function getMessageClasses(type: string) {
    switch (type) {
      case 'info':
        return 'bg-blue-50 border-blue-200 text-blue-800';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      case 'error':
        return 'bg-red-50 border-red-200 text-red-800';
      case 'success':
        return 'bg-green-50 border-green-200 text-green-800';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800';
    }
  }
  
  onMount(() => {
    // Subscribe to the syslog messages store
    const unsubscribe = syslog.messages.subscribe(value => {
      messages = value;
    });
    
    return unsubscribe;
  });
</script>

<div class="flex flex-col h-full overflow-hidden">
  <div class="flex items-center justify-between px-2 py-1 border-b">
    <div class="flex items-center">
      <span class="text-sm font-medium">System Logs</span>
      <span class="ml-2 text-xs text-muted-foreground">({messages.length} messages)</span>
    </div>
    <Button variant="outline" size="sm" onclick={clearMessages}>
      Clear
    </Button>
  </div>
  
  <div class="flex-1 overflow-auto p-2">
    {#if messages.length === 0}
      <div class="text-center text-muted-foreground py-8">
        <p>No system messages</p>
      </div>
    {:else}
      <div class="space-y-1">
        {#each messages as msg (msg.id)}
          <div class="p-2 rounded border {getMessageClasses(msg.type)} mb-1">
            <div class="flex items-center gap-2 mb-1">
              <span class="text-xs text-gray-500">[{formatTime(msg.time)}]</span>
              <span class="text-xs font-medium px-1.5 py-0.5 rounded bg-gray-200">{msg.source}</span>
              <span class="text-xs font-medium px-1.5 py-0.5 rounded border">{msg.type}</span>
            </div>
            <div class="text-sm">
              {msg.message}
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>
