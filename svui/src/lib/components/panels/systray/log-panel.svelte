<script lang="ts">
  import { syslog } from "$lib/services/syslog.service";
  import type { SyslogMessage } from "$lib/types/syslog.types";
  import { Button } from "$lib/components/ui/button";
  import { Trash2, Filter } from "@lucide/svelte";
  
  // Get reactive messages directly from syslog service
  const messages = syslog.messages;
  
  // Simple filtering state
  let showFilter = $state(false);
  let filterType = $state<'all' | 'info' | 'warning' | 'error' | 'success'>('all');
  let filterSource = $state<'all' | 'system' | 'api' | 'controller' | 'ui' | 'pyscript' | '3dsim'>('all');
  
  // Filtered messages
  const filteredMessages = $derived(() => {
    if (!showFilter || (filterType === 'all' && filterSource === 'all')) {
      return messages;
    }
    return messages.filter(msg => {
      const typeMatch = filterType === 'all' || msg.type === filterType;
      const sourceMatch = filterSource === 'all' || msg.source === filterSource;
      return typeMatch && sourceMatch;
    });
  });
  
  // Clear all messages
  function clearMessages() {
    syslog.clear();
  }
  
  // Toggle filter panel
  function toggleFilter() {
    showFilter = !showFilter;
    if (!showFilter) {
      filterType = 'all';
      filterSource = 'all';
    }
  }
  
  // Format the timestamp
  function formatTime(date: Date): string {
    return date.toLocaleTimeString('en-US', { hour12: false }).slice(0, 8);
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
</script>

<div class="flex flex-col h-full overflow-hidden">
  <div class="flex items-center justify-between px-2 py-1 border-b">
    <div class="flex items-center">
      <span class="text-sm font-medium">System Logs</span>
      <span class="ml-2 text-xs text-muted-foreground">({filteredMessages().length} messages)</span>
    </div>
    <div class="flex items-center gap-1">
      <Button 
        variant="ghost" 
        size="sm" 
        on:click={toggleFilter}
        class={showFilter ? 'bg-accent' : ''}
        title="Toggle Filters"
      >
        <Filter class="size-4" />
      </Button>
      <Button 
        variant="ghost" 
        size="sm" 
        on:click={clearMessages} 
        title="Clear Logs"
      >
        <Trash2 class="size-4" />
      </Button>
    </div>
  </div>
  
  <!-- Optional Filter Bar -->
  {#if showFilter}
    <div class="flex items-center gap-2 p-2 border-b bg-muted/30 text-xs">
      <select bind:value={filterType} class="px-2 py-1 rounded border">
        <option value="all">All Types</option>
        <option value="info">Info</option>
        <option value="warning">Warning</option>
        <option value="error">Error</option>
        <option value="success">Success</option>
      </select>
      <select bind:value={filterSource} class="px-2 py-1 rounded border">
        <option value="all">All Sources</option>
        <option value="system">System</option>
        <option value="api">API</option>
        <option value="controller">Controller</option>
        <option value="ui">UI</option>
        <option value="pyscript">PyScript</option>
        <option value="3dsim">3D Sim</option>
      </select>
    </div>
  {/if}
  
  <div class="flex-1 overflow-auto p-2">
    {#if filteredMessages().length === 0}
      <div class="text-center text-muted-foreground py-8">
        <p>No system messages</p>
      </div>
    {:else}
      <div class="space-y-1">
        {#each filteredMessages() as msg (msg.id)}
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
