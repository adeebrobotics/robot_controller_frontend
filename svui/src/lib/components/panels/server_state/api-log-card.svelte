<script lang="ts">
    import * as Card from '$lib/components/ui/card';
    import { Button } from '$lib/components/ui/button/index.js';
    import { Badge } from '$lib/components/ui/badge/index.js';
    import { Separator } from '$lib/components/ui/separator/index.js';
    import { ChevronDown, ChevronUp, RotateCcw, Square } from '@lucide/svelte';
    import { apiStore, type ApiLogEntry } from '$lib/stores/system/api.svelte';

    // Local state
    let isExpanded = false;
    let expandedEntries = new Set<string>();

    // Function to toggle card expansion
    function toggleExpansion() {
        isExpanded = !isExpanded;
    }

    // Function to toggle entry expansion
    function toggleEntryExpansion(entryId: string) {
        if (expandedEntries.has(entryId)) {
            expandedEntries.delete(entryId);
        } else {
            expandedEntries.add(entryId);
        }
        expandedEntries = new Set(expandedEntries); // Trigger reactivity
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

    // Function to get summary of payload
    function getPayloadSummary(payload: any): string {
        if (!payload) return 'none';
        
        if (Array.isArray(payload)) {
            return `Array[${payload.length}]`;
        }
        
        if (typeof payload === 'object') {
            const keys = Object.keys(payload);
            return keys.length === 0 ? '{}' : `{${keys.slice(0, 2).join(', ')}${keys.length > 2 ? '...' : ''}}`;
        }
        
        return String(payload).substring(0, 20) + (String(payload).length > 20 ? '...' : '');
    }

    // Clear log function
    function clearLog() {
        apiStore.clearLog();
        expandedEntries.clear();
        expandedEntries = new Set(expandedEntries);
    }

    // Clear waiting function
    function clearWaiting() {
        apiStore.clearWaiting();
    }
</script>

<Card.Root>
    <Card.Header class="p-4">
        <div class="flex items-center justify-between">
            <div class="flex items-center space-x-2">
                <Card.Title class="text-sm">API Activity</Card.Title>
                {#if apiStore.isWaiting}
                    <Badge variant="secondary" class="animate-pulse">
                        Waiting
                    </Badge>
                {/if}
                {#if apiStore.log.length > 0}
                                    <Badge variant="outline">
                    {apiStore.log.length} entries
                </Badge>
                {#if apiStore.activeReqAndWaitEndpoints.size > 0}
                    <Badge variant="secondary" class="animate-pulse">
                        {apiStore.activeReqAndWaitEndpoints.size} reqAndWait
                    </Badge>
                {/if}
                {/if}
            </div>
            <div class="flex items-center space-x-2">
                <Button 
                    variant="ghost" 
                    size="sm"
                    disabled={apiStore.log.length === 0}
                    onclick={clearLog}
                    title="Clear Log"
                >
                    <RotateCcw class="h-3 w-3" />
                </Button>
                <Button 
                    variant="ghost" 
                    size="sm"
                    disabled={!apiStore.isWaiting}
                    onclick={clearWaiting}
                    title="Clear Waiting"
                >
                    <Square class="h-3 w-3" />
                </Button>
                <Button 
                    variant="ghost" 
                    size="icon"
                    class="h-8 w-8"
                    onclick={toggleExpansion}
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

    {#if isExpanded}
        <Card.Content class="px-4 pb-4 pt-0">
            {#if apiStore.log.length === 0}
                <div class="text-center py-8 text-muted-foreground">
                    <p class="text-sm">No API activity yet</p>
                    <p class="text-xs mt-1">Use the test cards below to generate API calls</p>
                    <p class="text-xs mt-1 opacity-60">Stores last 1000 API requests</p>
                </div>
            {:else}
                <div class="h-80 overflow-y-auto">
                    <div class="space-y-2">
                        {#each apiStore.log.slice().reverse() as entry (entry.id)}
                            <div class="border rounded-lg p-3 {entry.isWaiting ? 'border-yellow-200 dark:border-yellow-800' : entry.success ? 'border-green-200 dark:border-green-800' : 'border-red-200 dark:border-red-800'}">
                                <div class="flex items-center justify-between">
                                    <div class="flex items-center space-x-2 flex-1 min-w-0">
                                        <Badge class="{getMethodColor(entry.method)} text-xs px-2 py-0.5">
                                            {entry.isReqAndWait ? 'REQ+WAIT' : entry.method}
                                        </Badge>
                                        <span class="text-sm font-mono truncate">
                                            {entry.endpoint}
                                        </span>
                                        {#if entry.isWaiting}
                                            <Badge class="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 text-xs px-2 py-0.5 animate-pulse">
                                                WAITING
                                            </Badge>
                                        {:else}
                                            <Badge class="{getStatusColor(entry)} text-xs px-2 py-0.5">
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
                                    <div class="mt-3 space-y-2">
                                        <Separator />
                                        
                                        {#if entry.requestData}
                                            <div>
                                                <p class="text-xs font-medium mb-1 text-muted-foreground">Request:</p>
                                                <pre class="bg-muted p-2 rounded text-xs overflow-auto max-h-32">
{JSON.stringify(entry.requestData, null, 2)}
                                                </pre>
                                            </div>
                                        {/if}

                                        {#if entry.responseData}
                                            <div>
                                                <p class="text-xs font-medium mb-1 text-muted-foreground">
                                                    {entry.isReqAndWait ? 'Final Response:' : 'Response:'}
                                                </p>
                                                <pre class="bg-muted p-2 rounded text-xs overflow-auto max-h-32">
{JSON.stringify(entry.responseData, null, 2)}
                                                </pre>
                                            </div>
                                        {/if}

                                        {#if entry.isReqAndWait && entry.getResponses && entry.getResponses.length > 0}
                                            <div>
                                                <p class="text-xs font-medium mb-1 text-muted-foreground">
                                                    GET Responses ({entry.getResponses.length}):
                                                </p>
                                                <div class="space-y-2 max-h-48 overflow-y-auto">
                                                    {#each entry.getResponses as getResp, index}
                                                        <div class="bg-muted/50 p-2 rounded text-xs">
                                                            <div class="flex justify-between items-center mb-1">
                                                                <span class="font-medium">GET #{index + 1}</span>
                                                                <div class="flex items-center space-x-2">
                                                                    <Badge class="{getResp.success ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'} text-xs px-1 py-0">
                                                                        {getResp.success ? getResp.status || 'OK' : getResp.error?.code || 'ERROR'}
                                                                    </Badge>
                                                                    <span class="text-muted-foreground">
                                                                        {formatTimestamp(getResp.timestamp)}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            {#if getResp.responseData}
                                                                <pre class="bg-background p-1 rounded overflow-auto max-h-20">
{JSON.stringify(getResp.responseData, null, 2)}
                                                                </pre>
                                                            {/if}
                                                            {#if getResp.error}
                                                                <pre class="bg-destructive/10 border border-destructive/20 p-1 rounded overflow-auto max-h-20 text-destructive">
{JSON.stringify(getResp.error, null, 2)}
                                                                </pre>
                                                            {/if}
                                                        </div>
                                                    {/each}
                                                </div>
                                            </div>
                                        {/if}

                                        {#if entry.error}
                                            <div>
                                                <p class="text-xs font-medium mb-1 text-destructive">Error:</p>
                                                <pre class="bg-destructive/10 border border-destructive/20 p-2 rounded text-xs overflow-auto max-h-32 text-destructive">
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
                </div>
            {/if}
        </Card.Content>
    {/if}
</Card.Root>
