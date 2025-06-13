<script lang="ts">
    import * as Card from '$lib/components/ui/card';
    import { Button } from '$lib/components/ui/button/index.js';
    import { writable, type Writable } from 'svelte/store';
    import { ChevronDown, ChevronUp } from '@lucide/svelte';
    import type { ApiEndpoint } from '$lib/config/api-endpoints';

    // Props
    export let endpoint: ApiEndpoint;
    export let isActive: boolean;
    export let isLoading: boolean;
    export let isDisabled: boolean;
    export let apiResponse: any = null;
    
    // Local state
    let isExpanded = false;

    // Function to toggle card expansion
    function toggleExpansion() {
        isExpanded = !isExpanded;
    }

    // Function to call API endpoint
    export let onRunClick: (endpoint: ApiEndpoint) => void;

    // Function to get summary of payload
    function getPayloadSummary(payload: any): string {
        if (!payload) return '';
        
        const keys = Object.keys(payload);
        if (keys.length === 0) return '';
        
        // For arrays, show length
        if (Array.isArray(payload)) {
            return `Array[${payload.length}]`;
        }
        
        // Show first few parameters with their values
        const MAX_PARAMS_TO_SHOW = 2;
        const visibleParams = keys.slice(0, MAX_PARAMS_TO_SHOW);
        const remainingCount = keys.length - MAX_PARAMS_TO_SHOW;
        
        let summary = visibleParams.map(key => {
            const value = payload[key];
            // Format the value based on its type
            if (value === null) return `${key}: null`;
            if (value === undefined) return `${key}: undefined`;
            if (typeof value === 'string') return `${key}: "${value.length > 10 ? value.substring(0, 10) + '...' : value}"`;
            if (typeof value === 'object') return `${key}: ${Array.isArray(value) ? `[${value.length}]` : '{...}'}`;
            return `${key}: ${value}`;
        }).join(', ');
        
        // Add the count of remaining parameters if any
        if (remainingCount > 0) {
            summary += ` +${remainingCount} more`;
        }
        
        return summary;
    }

    // Function to check if response contains an error
    function hasError(response: any): boolean {
        if (!response) return false;
        
        // Check for common error indicators
        if (response.error) return true;
        if (response.success === false) return true;
        if (response.rslt !== undefined && response.rslt !== 0) return true;
        
        return false;
    }
    
    // Auto-expand when we get a response
    $: if (apiResponse && isActive) {
        isExpanded = true;
    }
</script>

<Card.Root>
    <Card.Header class="p-4">
        <div class="flex items-center justify-between">
            <div class="flex-1">
                <div class="flex items-center justify-between">
                    <div>
                        <Card.Title class="text-sm">{endpoint.name}</Card.Title>
                        {#if endpoint.payload && getPayloadSummary(endpoint.payload)}
                            <p class="text-xs text-muted-foreground mt-1">
                                {getPayloadSummary(endpoint.payload)}
                            </p>
                        {/if}
                    </div>
                    <div class="flex items-center space-x-2">
                        {#if (endpoint.payload && Object.keys(endpoint.payload).length > 0) || (apiResponse && isActive)}
                            <Button 
                                variant="ghost" 
                                size="icon"
                                class="h-8 w-8"
                                on:click={toggleExpansion}
                            >
                                {#if isExpanded}
                                    <ChevronUp class="h-4 w-4" />
                                {:else}
                                    <ChevronDown class="h-4 w-4" />
                                {/if}
                            </Button>
                        {/if}
                        <Button 
                            variant="outline" 
                            size="sm"
                            disabled={isLoading || isDisabled}
                            on:click={() => onRunClick(endpoint)}
                        >
                            {#if isLoading && isActive}
                                <div class="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin mr-2"></div>
                                Running...
                            {:else}
                                Run
                            {/if}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    </Card.Header>

    {#if isExpanded}
        {#if endpoint.payload}
            <Card.Content class="px-4 pb-2 pt-0">
                <div>
                    <p class="text-xs font-medium mb-1 text-muted-foreground">Payload:</p>
                    <pre class="bg-muted p-2 rounded text-xs overflow-auto">
{JSON.stringify(endpoint.payload, null, 2)}
                    </pre>
                </div>
            </Card.Content>
        {/if}

        {#if apiResponse && isActive}
            <Card.Content class="px-4 pb-4 {endpoint.payload ? 'pt-0' : 'pt-0'}">
                <div class="mt-2">
                    <p class="text-xs font-medium mb-1 text-muted-foreground">Response:</p>
                    <pre class="bg-muted p-2 rounded text-xs overflow-auto {hasError(apiResponse) ? 'border-destructive border text-destructive' : ''}">
{JSON.stringify(apiResponse, null, 2)}
                    </pre>
                </div>
            </Card.Content>
        {/if}
    {/if}
</Card.Root>
