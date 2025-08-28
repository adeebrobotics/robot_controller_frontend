<script lang="ts">
  import * as Popover from "$lib/components/ui/popover";
  import { Button } from "$lib/components/ui/button";
  import { Checkbox } from "$lib/components/ui/checkbox";
  import { Badge } from "$lib/components/ui/badge";
  import { Funnel } from "@lucide/svelte";
  import { Info, AlertTriangle, AlertCircle, CheckCircle } from "@lucide/svelte";
  import { Settings, Terminal, Cpu, Monitor, FileCode2, Box } from "@lucide/svelte";
  import type { MessageType, MessageSource } from "$lib/types/syslog.types";
  import { getTypeColorClasses, getSourceBadgeVariant } from "../parts/badge-utils.svelte";

  // Props
  let {
    showFilterPopover = $bindable(),
    selectedTypes = $bindable(),
    selectedSources = $bindable(),
    messageTypes,
    messageSources,
    hasActiveFilters,
    toggleType,
    toggleSource,
    clearFilters
  }: {
    showFilterPopover: boolean;
    selectedTypes: MessageType[];
    selectedSources: MessageSource[];
    messageTypes: MessageType[];
    messageSources: MessageSource[];
    hasActiveFilters: () => boolean;
    toggleType: (type: MessageType) => void;
    toggleSource: (source: MessageSource) => void;
    clearFilters: () => void;
  } = $props();

  // Select all/none functionality for types
  function toggleAllTypes() {
    if (selectedTypes.length === messageTypes.length) {
      // All selected, deselect all
      selectedTypes.length = 0;
    } else {
      // Not all selected, select all
      selectedTypes.length = 0;
      selectedTypes.push(...messageTypes);
    }
  }

  // Select all/none functionality for sources
  function toggleAllSources() {
    if (selectedSources.length === messageSources.length) {
      // All selected, deselect all
      selectedSources.length = 0;
    } else {
      // Not all selected, select all
      selectedSources.length = 0;
      selectedSources.push(...messageSources);
    }
  }

  // Get checkbox state for types (checked, unchecked, or indeterminate)
  function getTypesCheckboxState() {
    if (selectedTypes.length === 0) return { checked: false, indeterminate: false };
    if (selectedTypes.length === messageTypes.length) return { checked: true, indeterminate: false };
    return { checked: true, indeterminate: true };
  }

  // Get checkbox state for sources (checked, unchecked, or indeterminate)
  function getSourcesCheckboxState() {
    if (selectedSources.length === 0) return { checked: false, indeterminate: false };
    if (selectedSources.length === messageSources.length) return { checked: true, indeterminate: false };
    return { checked: true, indeterminate: true };
  }
</script>

<Popover.Root bind:open={showFilterPopover}>
  <Popover.Trigger 
    class="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 px-3 {hasActiveFilters() ? 'bg-accent' : ''}"
    title="Filter Logs"
  >
    <Funnel class="size-4" />
  </Popover.Trigger>

  <Popover.Content class="w-96">
    <div class="grid gap-3">
      <div class="space-y-1">
        <h4 class="font-medium leading-none">Filter Logs</h4>
      </div>

      <!-- Two Column Layout -->
      <div class="grid grid-cols-2 gap-4 items-start">
        <!-- Message Types Filter -->
        <div class="grid">
          <div class="flex items-center space-x-2 mb-3">
            <Checkbox 
              id="all-types"
              checked={getTypesCheckboxState().checked}
              indeterminate={getTypesCheckboxState().indeterminate}
              onCheckedChange={toggleAllTypes}
            />
            <label 
              for="all-types" 
              class="text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer"
            >
              Types
            </label>
          </div>
          <div class="grid gap-1">
            {#each messageTypes as type}
              <div class="flex items-center space-x-2">
                <Checkbox 
                  id={`type-${type}`} 
                  checked={selectedTypes.includes(type)} 
                  onCheckedChange={() => toggleType(type)}
                />
                <label 
                  for={`type-${type}`} 
                  class="flex items-center gap-1.5 text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                >
                  {#if type === 'info'}
                    <Info class="w-3 h-3 text-blue-500" />
                  {:else if type === 'warning'}
                    <AlertTriangle class="w-3 h-3 text-yellow-500" />
                  {:else if type === 'error'}
                    <AlertCircle class="w-3 h-3 text-red-500" />
                  {:else if type === 'success'}
                    <CheckCircle class="w-3 h-3 text-green-500" />
                  {:else}
                    <Info class="w-3 h-3 text-gray-500" />
                  {/if}
                  <span class="capitalize">{type}</span>
                </label>
              </div>
            {/each}
          </div>
        </div>

        <!-- Message Sources Filter -->
        <div class="grid">
          <div class="flex items-center space-x-2 mb-3">
            <Checkbox 
              id="all-sources"
              checked={getSourcesCheckboxState().checked}
              indeterminate={getSourcesCheckboxState().indeterminate}
              onCheckedChange={toggleAllSources}
            />
            <label 
              for="all-sources" 
              class="text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer"
            >
              Sources
            </label>
          </div>
          <div class="grid gap-1">
            {#each messageSources as source}
              <div class="flex items-center space-x-2">
                <Checkbox 
                  id={`source-${source}`} 
                  checked={selectedSources.includes(source)} 
                  onCheckedChange={() => toggleSource(source)}
                />
                <label 
                  for={`source-${source}`} 
                  class="flex items-center gap-1.5 text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                >
                  {#if source === 'system'}
                    <Settings class="w-3 h-3 text-gray-600" />
                  {:else if source === 'api'}
                    <Terminal class="w-3 h-3 text-blue-600" />
                  {:else if source === 'controller'}
                    <Cpu class="w-3 h-3 text-red-600" />
                  {:else if source === 'ui'}
                    <Monitor class="w-3 h-3 text-green-600" />
                  {:else if source === 'pyscript'}
                    <FileCode2 class="w-3 h-3 text-yellow-600" />
                  {:else if source === '3dsim'}
                    <Box class="w-3 h-3 text-purple-600" />
                  {:else}
                    <Terminal class="w-3 h-3 text-gray-600" />
                  {/if}
                  <span class="capitalize">{source}</span>
                </label>
              </div>
            {/each}
          </div>
        </div>
      </div>
    </div>
  </Popover.Content>
</Popover.Root>
