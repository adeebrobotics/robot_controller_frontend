<script lang="ts">
  import { syslog } from "$lib/services/syslog.service";
  import type { SyslogMessage, MessageType, MessageSource } from "$lib/types/syslog.types";
  import { Button } from "$lib/components/ui/button";
  import { Badge } from "$lib/components/ui/badge";
  import * as AlertDialog from "$lib/components/ui/alert-dialog";
  import { Trash2, X } from "@lucide/svelte";
  import { Info, AlertTriangle, AlertCircle, CheckCircle } from "@lucide/svelte";
  import { Settings, Terminal, Cpu, Monitor, FileCode2, Box } from "@lucide/svelte";
  import LogFilterPopover from "./dialogs/log-filter-popover.svelte";
  import { getTypeColorClasses, getSourceColorClasses, getMessageClasses } from "./parts/badge-utils.svelte";
  import { onMount } from 'svelte';
  import { registerVoiceAppControls } from '$lib/services/voice-app-controls';

  // Get reactive messages from syslog service using Svelte 5 runes
  let messages = $state<SyslogMessage[]>([]);

  // Subscribe to messages store
  $effect(() => {
    const unsubscribe = syslog.messages.subscribe(value => {
      messages = value;
    });
    return unsubscribe;
  });

  // Multi-select filtering state
  let showFilterPopover = $state(false);
  let selectedTypes: MessageType[] = $state(['success', 'error', 'warning']); // Show success, errors and warnings by default
  let selectedSources: MessageSource[] = $state(['ui', 'system']); // Show ui and system sources by default

  // Confirmation dialog state
  let showClearConfirmation = $state(false);

  onMount(() => registerVoiceAppControls({
    logs_filter: () => { showFilterPopover = !showFilterPopover; },
    logs_clear: () => { syslog.clear(); },
    logs_filter_toggle: (filter) => {
      if (!filter) return;
      if (['info', 'warning', 'error', 'success'].includes(filter)) toggleType(filter as MessageType);
      else if (['system', 'api', 'controller', 'ui', 'pyscript', '3dsim'].includes(filter)) toggleSource(filter as MessageSource);
    },
  }));

  // Filtered messages
  const filteredMessages = $derived(() => {
    // If no types or sources are selected, show no messages
    if (selectedTypes.length === 0 || selectedSources.length === 0) {
      return [];
    }
    return messages.filter(msg => {
      const typeMatch = selectedTypes.includes(msg.type);
      const sourceMatch = selectedSources.includes(msg.source);
      return typeMatch && sourceMatch;
    });
  });

  // Show confirmation dialog for clearing messages
  function clearMessages() {
    showClearConfirmation = true;
  }

  // Actually clear all messages after confirmation
  function confirmClearMessages() {
    syslog.clear();
    showClearConfirmation = false;
  }

  // Toggle filter popover
  function toggleFilter() {
    showFilterPopover = !showFilterPopover;
  }

  // Format the timestamp
  function formatTime(date: Date): string {
    return date.toLocaleTimeString('en-US', { hour12: false }).slice(0, 8);
  }





  // Toggle type filter
  function toggleType(type: MessageType) {
    if (selectedTypes.includes(type)) {
      selectedTypes = selectedTypes.filter(t => t !== type);
    } else {
      selectedTypes = [...selectedTypes, type];
    }
  }

  // Toggle source filter
  function toggleSource(source: MessageSource) {
    if (selectedSources.includes(source)) {
      selectedSources = selectedSources.filter(s => s !== source);
    } else {
      selectedSources = [...selectedSources, source];
    }
  }

  // Clear all filters
  function clearFilters() {
    selectedTypes = [];
    selectedSources = [];
  }

  // Check if there are active filters
  const hasActiveFilters = $derived(() => {
    return selectedTypes.length > 0 || selectedSources.length > 0;
  });

  // Message types
  const messageTypes: MessageType[] = ['info', 'warning', 'error', 'success'];

  // Message sources
  const messageSources: MessageSource[] = ['system', 'api', 'controller', 'ui', 'pyscript', '3dsim'];
</script>

<div class="flex flex-col h-full overflow-hidden">
  <div class="flex items-center justify-between px-2 py-1 border-b">
    <div class="flex items-center gap-2">
      <span class="text-sm font-medium">System Logs</span>
      <span class="text-xs text-muted-foreground">({filteredMessages().length} messages)</span>

      <!-- Active filter badges -->
      {#if hasActiveFilters()}
        <div class="flex flex-wrap gap-1 max-w-75 overflow-hidden">
            {#each selectedTypes.slice(0, 25) as type}
            <Badge variant="outline" class="{getTypeColorClasses(type)} text-[10px] py-0 h-5">
              {type}
              <button class="ml-1" onclick={() => toggleType(type)}>
                <X class="size-3" />
              </button>
            </Badge>
          {/each}

          {#each selectedSources as source}
            <Badge variant="outline" class="{getSourceColorClasses(source)} text-[10px] py-0 h-5">
              {source}
              <button class="ml-1" onclick={() => toggleSource(source)}>
                <X class="size-3" />
              </button>
            </Badge>
          {/each}
        </div>
      {/if}
    </div>

    <div class="flex items-center gap-1">
      <LogFilterPopover
        bind:showFilterPopover
        bind:selectedTypes
        bind:selectedSources
        {messageTypes}
        {messageSources}
        {hasActiveFilters}
        {toggleType}
        {toggleSource}
        {clearFilters}
      />

      <Button
        variant="ghost"
        size="sm"
        onclick={clearMessages}
        title="Clear Logs"
      >
        <Trash2 class="size-4" />
      </Button>
    </div>
  </div>


  <div class="flex-1 overflow-auto p-2">
    {#if filteredMessages().length === 0}
      <div class="text-center text-muted-foreground py-8">
        <p>No system messages</p>
      </div>
    {:else}
      <div class="space-y-0.5">
        {#each filteredMessages() as msg, index (`${msg.id || 'msg'}-${index}`)}
          <div class="px-2 py-1 rounded border {getMessageClasses(msg.type)} text-xs flex items-center gap-2 truncate">
            <span class="text-gray-500 shrink-0">[{formatTime(msg.time)}]</span>
            <div class="shrink-0 p-1 rounded border {getSourceColorClasses(msg.source)}" title="{msg.source}">
              {#if msg.source === 'system'}
                <Settings class="w-3 h-3" />
              {:else if msg.source === 'api'}
                <Terminal class="w-3 h-3" />
              {:else if msg.source === 'controller'}
                <Cpu class="w-3 h-3" />
              {:else if msg.source === 'ui'}
                <Monitor class="w-3 h-3" />
              {:else if msg.source === 'pyscript'}
                <FileCode2 class="w-3 h-3" />
              {:else if msg.source === '3dsim'}
                <Box class="w-3 h-3" />
              {:else}
                <Terminal class="w-3 h-3" />
              {/if}
            </div>
            <div class="flex items-center gap-1.5 px-1.5 py-0.5 rounded border shrink-0 {getTypeColorClasses(msg.type)}">
              {#if msg.type === 'info'}
                <Info class="w-3 h-3" />
              {:else if msg.type === 'warning'}
                <AlertTriangle class="w-3 h-3" />
              {:else if msg.type === 'error'}
                <AlertCircle class="w-3 h-3" />
              {:else if msg.type === 'success'}
                <CheckCircle class="w-3 h-3" />
              {:else}
                <Info class="w-3 h-3" />
              {/if}
              {msg.type}
            </div>
            <span class="flex-1 truncate">{msg.message}</span>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

<!-- Clear Messages Confirmation Dialog -->
<AlertDialog.Root bind:open={showClearConfirmation}>
  <AlertDialog.Content>
    <AlertDialog.Header>
      <AlertDialog.Title>Clear All Messages</AlertDialog.Title>
      <AlertDialog.Description>
        Are you sure you want to clear all {messages.length} message{messages.length === 1 ? '' : 's'}? This action cannot be undone.
      </AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Footer>
      <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
      <AlertDialog.Action onclick={confirmClearMessages}>Clear Messages</AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>
