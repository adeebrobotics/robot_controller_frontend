<script lang="ts">
    import * as Card from '$lib/components/ui/card';
    import { Button } from '$lib/components/ui/button/index.js';
    import { Badge } from '$lib/components/ui/badge/index.js';
    import { Separator } from '$lib/components/ui/separator/index.js';
    import { ChevronDown, ChevronUp, Play, RotateCcw, Square, X } from '@lucide/svelte';
    import { apiStore, type ApiLogEntry } from '$lib/stores/system/api.svelte';
    import { ui } from '$lib/stores/system/ui.svelte';

    interface ApiEndpointGroup {
        callName: string;
        totalCalls: number;
        errorCalls: number;
        latestTimestamp: number;
        entries: ApiLogEntry[];
    }

    interface ActiveLogData {
        groups: ApiEndpointGroup[];
        totalCalls: number;
        totalErrors: number;
    }

    const emptyLogData: ActiveLogData = {
        groups: [],
        totalCalls: 0,
        totalErrors: 0
    };

    // Local state
    let isExpanded = $state(false);
    let expandedEntries = $state(new Set<string>());
    let expandedGroups = $state(new Set<string>());

    // Only compute and subscribe when expanded AND server_state panel is active
    let isVisible = $derived(isExpanded && ui.isPanel('server_state'));

    // Function to toggle card expansion
    function toggleExpansion() {
        isExpanded = !isExpanded;
    }

    // Helper to determine if an entry represents an error
    function isErrorEntry(entry: ApiLogEntry): boolean {
        return !entry.success && (entry.endTime !== undefined || !!entry.error);
    }

    // Helper to determine if an entry is still waiting
    function isWaitingEntry(entry: ApiLogEntry): boolean {
        return entry.endTime === undefined && !entry.error;
    }

    // Extract base API call name (e.g. 'get_status_inst', 'init_network/12345' -> 'init_network')
    function getEndpointGroupKey(endpoint: string): string {
        if (!endpoint) return 'unknown';
        let cleaned = endpoint.split('?')[0].trim();
        if (cleaned.startsWith('/')) {
            cleaned = cleaned.substring(1);
        }
        const parts = cleaned.split('/');
        if (parts.length > 1 && /^\d+$/.test(parts[parts.length - 1])) {
            return parts.slice(0, -1).join('/');
        }
        return cleaned || 'unknown';
    }

    // Derived reactive groups and error count - ONLY evaluated when isVisible is true
    let activeLogData = $derived.by<ActiveLogData>(() => {
        if (!isVisible) {
            return emptyLogData;
        }

        const log = apiStore.log;
        const map = new Map<string, ApiEndpointGroup>();
        let totalErrors = 0;

        for (const entry of log) {
            const isError = isErrorEntry(entry);
            if (isError) {
                totalErrors++;
            }

            const key = getEndpointGroupKey(entry.endpoint);
            let group = map.get(key);
            if (!group) {
                group = {
                    callName: key,
                    totalCalls: 0,
                    errorCalls: 0,
                    latestTimestamp: entry.startTime,
                    entries: []
                };
                map.set(key, group);
            }
            group.totalCalls++;
            if (isError) {
                group.errorCalls++;
            }
            if (entry.startTime > group.latestTimestamp) {
                group.latestTimestamp = entry.startTime;
            }
            group.entries.push(entry);
        }

        const groups = Array.from(map.values()).sort((a, b) => b.latestTimestamp - a.latestTimestamp);
        for (const group of groups) {
            group.entries.sort((a, b) => b.startTime - a.startTime);
        }

        return {
            groups,
            totalCalls: log.length,
            totalErrors
        };
    });

    let groupedCalls = $derived(activeLogData.groups);
    let totalErrorCalls = $derived(activeLogData.totalErrors);
    let totalCalls = $derived(activeLogData.totalCalls);

    // Function to toggle group expansion
    function toggleGroupExpansion(groupKey: string) {
        if (expandedGroups.has(groupKey)) {
            expandedGroups.delete(groupKey);
        } else {
            expandedGroups.add(groupKey);
        }
        expandedGroups = new Set(expandedGroups);
    }

    function expandAllGroups() {
        expandedGroups = new Set(groupedCalls.map(g => g.callName));
    }

    function collapseAllGroups() {
        expandedGroups = new Set();
    }

    // Function to toggle entry expansion
    function toggleEntryExpansion(entryId: string) {
        if (expandedEntries.has(entryId)) {
            expandedEntries.delete(entryId);
        } else {
            expandedEntries.add(entryId);
        }
        expandedEntries = new Set(expandedEntries);
    }

    // Function to format timestamp
    function formatTimestamp(timestamp: number): string {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', { 
            hour12: false, 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit',
            fractionalSecondDigits: 3
        });
    }

    // Function to format duration
    function formatDuration(duration?: number): string {
        if (duration === undefined) return '-';
        if (duration < 1000) return `${duration}ms`;
        return `${(duration / 1000).toFixed(2)}s`;
    }

    // Function to get method color
    function getMethodColor(method: string): string {
        switch (method) {
            case 'GET': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
            case 'POST': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
            case 'PUT': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
            case 'DELETE': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
            default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
        }
    }

    // Function to get status color
    function getStatusColor(entry: ApiLogEntry): string {
        if (!entry.success) {
            return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
        }
        if (entry.status && entry.status >= 200 && entry.status < 300) {
            return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
        }
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }

    // Clear log function
    function clearLog() {
        apiStore.clearLog();
        expandedEntries.clear();
        expandedEntries = new Set(expandedEntries);
        expandedGroups.clear();
        expandedGroups = new Set(expandedGroups);
    }

    // Clear waiting function
    function clearWaiting() {
        apiStore.clearWaiting();
    }

    function toggleTracking() {
        apiStore.setTracking(!apiStore.isTracking);
    }
</script>

<Card.Root>
    <Card.Header class="p-4 cursor-pointer select-none" onclick={toggleExpansion}>
        <div class="flex items-center justify-between">
            <div class="flex items-center space-x-2">
                <Card.Title class="text-sm">API Activity</Card.Title>
                {#if isVisible}
                    {#if apiStore.isWaiting}
                        <Badge variant="secondary" class="animate-pulse">
                            Waiting
                        </Badge>
                    {/if}
                    {#if totalCalls > 0}
                        <Badge variant="outline">
                            {totalCalls} {totalCalls === 1 ? 'call' : 'calls'}
                        </Badge>
                        {#if totalErrorCalls > 0}
                            <Badge variant="destructive">
                                {totalErrorCalls} {totalErrorCalls === 1 ? 'error' : 'errors'}
                            </Badge>
                        {/if}
                    {/if}
                {/if}
            </div>
            <div class="flex items-center space-x-2">
                {#if isVisible}
                    <Button 
                        variant="ghost" 
                        size="sm"
                        disabled={totalCalls === 0}
                        onclick={(e) => { e.stopPropagation(); clearLog(); }}
                        title="Clear Log"
                    >
                        <RotateCcw class="h-3 w-3" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onclick={(e) => { e.stopPropagation(); toggleTracking(); }}
                        title={apiStore.isTracking ? 'Stop API tracking' : 'Resume API tracking'}
                        aria-label={apiStore.isTracking ? 'Stop API tracking' : 'Resume API tracking'}
                    >
                        {#if apiStore.isTracking}
                            <Square class="h-3 w-3" />
                        {:else}
                            <Play class="h-3 w-3" />
                        {/if}
                    </Button>
                    <Button 
                        variant="ghost" 
                        size="sm"
                        disabled={!apiStore.isWaiting}
                        onclick={(e) => { e.stopPropagation(); clearWaiting(); }}
                        title="Clear Waiting"
                        aria-label="Clear Waiting"
                    >
                        <X class="h-3 w-3" />
                    </Button>
                {/if}
                <Button 
                    variant="ghost" 
                    size="icon"
                    class="h-8 w-8"
                    onclick={(e) => { e.stopPropagation(); toggleExpansion(); }}
                >
                    {#if isExpanded}
                        <ChevronUp class="h-4 w-4" />
                    {:else}
                        <ChevronDown class="h-4 w-4" />
                    {/if}
                </Button>
            </div>
        </div>
    </Card.Header>

    {#if isVisible}
        <Card.Content class="px-4 pb-4 pt-0">
            {#if totalCalls === 0}
                <div class="text-center py-8 text-muted-foreground">
                    <p class="text-sm">{apiStore.isTracking ? 'No API activity yet' : 'API activity tracking is off'}</p>
                    <p class="text-xs mt-1">{apiStore.isTracking ? 'Use the controller to generate API calls' : 'Enable tracking to record API calls; warning messages remain active'}</p>
                </div>
            {:else}
                <div class="flex items-center justify-between mb-2 text-xs text-muted-foreground">
                    <span>{groupedCalls.length} {groupedCalls.length === 1 ? 'call type' : 'call types'}</span>
                    <div class="flex items-center space-x-1">
                        <Button variant="ghost" size="sm" class="h-6 px-2 text-xs" onclick={expandAllGroups}>
                            Expand all
                        </Button>
                        <span>•</span>
                        <Button variant="ghost" size="sm" class="h-6 px-2 text-xs" onclick={collapseAllGroups}>
                            Collapse all
                        </Button>
                    </div>
                </div>

                <div class="h-80 overflow-y-auto pr-1 touch-pan-y overscroll-y-contain [-webkit-overflow-scrolling:touch]">
                    <div class="space-y-2">
                        {#each groupedCalls as group (group.callName)}
                            <div class="border rounded-lg overflow-hidden bg-card/60 transition-colors {group.errorCalls > 0 ? 'border-red-300 dark:border-red-900/60' : 'border-border'}">
                                <!-- Group Header Trigger -->
                                <button
                                    type="button"
                                    class="w-full flex items-center justify-between p-3 text-left hover:bg-muted/50 transition-colors cursor-pointer"
                                    onclick={() => toggleGroupExpansion(group.callName)}
                                >
                                    <div class="flex items-center space-x-2 min-w-0 flex-1">
                                        <span class="text-sm font-mono font-semibold truncate text-foreground">
                                            {group.callName}
                                        </span>
                                        <Badge variant="outline" class="text-xs px-2 py-0.5">
                                            {group.totalCalls} {group.totalCalls === 1 ? 'call' : 'calls'}
                                        </Badge>
                                        {#if group.errorCalls > 0}
                                            <Badge variant="destructive" class="text-xs px-2 py-0.5 font-medium">
                                                {group.errorCalls} {group.errorCalls === 1 ? 'error' : 'errors'}
                                            </Badge>
                                        {:else}
                                            <Badge variant="secondary" class="text-xs px-2 py-0.5 text-muted-foreground font-normal">
                                                0 errors
                                            </Badge>
                                        {/if}
                                    </div>
                                    <div class="flex items-center space-x-2 text-xs text-muted-foreground pl-2">
                                        <span>{formatTimestamp(group.latestTimestamp)}</span>
                                        {#if expandedGroups.has(group.callName)}
                                            <ChevronUp class="h-4 w-4" />
                                        {:else}
                                            <ChevronDown class="h-4 w-4" />
                                        {/if}
                                    </div>
                                </button>

                                <!-- Group Calls List -->
                                {#if expandedGroups.has(group.callName)}
                                    <div class="border-t bg-muted/20 p-2 space-y-2">
                                        {#each group.entries as entry (entry.id)}
                                            <div class="border rounded-md p-2.5 bg-background {isWaitingEntry(entry) ? 'border-yellow-200 dark:border-yellow-800' : entry.success ? 'border-green-200 dark:border-green-800' : 'border-red-200 dark:border-red-800'}">
                                                <div class="flex items-center justify-between">
                                                    <div class="flex items-center space-x-2 flex-1 min-w-0">
                                                        <Badge class="{getMethodColor(entry.method)} text-xs px-1.5 py-0">
                                                            {entry.method}
                                                        </Badge>
                                                        <span class="text-xs font-mono truncate text-muted-foreground">
                                                            {entry.endpoint}
                                                        </span>
                                                        {#if isWaitingEntry(entry)}
                                                            <Badge class="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 text-xs px-1.5 py-0 animate-pulse">
                                                                WAITING
                                                            </Badge>
                                                        {:else}
                                                            <Badge class="{getStatusColor(entry)} text-xs px-1.5 py-0">
                                                                {entry.success ? entry.status || 'OK' : entry.error?.code || 'ERROR'}
                                                            </Badge>
                                                        {/if}
                                                    </div>
                                                    <div class="flex items-center space-x-2 text-xs text-muted-foreground">
                                                        <span>{formatDuration(entry.duration)}</span>
                                                        <span>{formatTimestamp(entry.startTime)}</span>
                                                        <Button 
                                                            variant="ghost" 
                                                            size="sm"
                                                            class="h-6 w-6 p-0"
                                                            onclick={() => toggleEntryExpansion(entry.id)}
                                                        >
                                                            {#if expandedEntries.has(entry.id)}
                                                                <ChevronUp class="h-3 w-3" />
                                                            {:else}
                                                                <ChevronDown class="h-3 w-3" />
                                                            {/if}
                                                        </Button>
                                                    </div>
                                                </div>

                                                {#if expandedEntries.has(entry.id)}
                                                    <div class="mt-2.5 space-y-2">
                                                        <Separator />
                                                        
                                                        {#if entry.requestData}
                                                            <div>
                                                                <p class="text-xs font-medium mb-1 text-muted-foreground">Request:</p>
                                                                <pre class="bg-muted p-2 rounded text-xs overflow-auto max-h-32 font-mono">
{JSON.stringify(entry.requestData, null, 2)}
                                                                </pre>
                                                            </div>
                                                        {/if}

                                                        {#if entry.responseData}
                                                            <div>
                                                                <p class="text-xs font-medium mb-1 text-muted-foreground">Response:</p>
                                                                <pre class="bg-muted p-2 rounded text-xs overflow-auto max-h-32 font-mono">
{JSON.stringify(entry.responseData, null, 2)}
                                                                </pre>
                                                            </div>
                                                        {/if}

                                                        {#if entry.error}
                                                            <div>
                                                                <p class="text-xs font-medium mb-1 text-destructive">Error:</p>
                                                                <pre class="bg-destructive/10 border border-destructive/20 p-2 rounded text-xs overflow-auto max-h-32 text-destructive font-mono">
{JSON.stringify(entry.error, null, 2)}
                                                                </pre>
                                                            </div>
                                                        {/if}

                                                        <div class="text-xs text-muted-foreground grid grid-cols-2 gap-2">
                                                            <div>Started: {formatTimestamp(entry.startTime)}</div>
                                                            {#if entry.endTime}
                                                                <div>Ended: {formatTimestamp(entry.endTime)}</div>
                                                            {/if}
                                                        </div>
                                                    </div>
                                                {/if}
                                            </div>
                                        {/each}
                                    </div>
                                {/if}
                            </div>
                        {/each}
                    </div>
                </div>
            {/if}
        </Card.Content>
    {/if}
</Card.Root>
