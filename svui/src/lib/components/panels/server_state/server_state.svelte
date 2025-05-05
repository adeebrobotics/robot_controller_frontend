<script lang="ts">
    import * as Accordion from '$lib/components/ui/accordion';
    import { Alert, AlertDescription } from '$lib/components/ui/alert';
    import { writable, get } from 'svelte/store';
    import { serverStore } from '$lib/stores/server';
    import { simulationStore } from '$lib/stores/simulation';
    import { onMount } from 'svelte';
    import { AlertCircle } from 'lucide-svelte';
    import { apiEndpoints, getGroupedEndpoints, type ApiEndpoint } from '$lib/config/api-endpoints';
    import ApiTestCard from './api-test-card.svelte';

    // Store for API responses
    const apiResponse = writable<any>(null);
    const isLoading = writable(false);
    const activeEndpoint = writable<string | null>(null);
    
    // Track the currently open accordion item
    const openAccordionItem = writable<string | null>(null);
    
    // Get grouped endpoints from config
    const groupedEndpoints = getGroupedEndpoints();

    // Check connection on mount
    onMount(() => {
        // Only check connection if we're already in simulation mode
        // if ($serverStore.simulationMode) {
            // serverStore.checkConnection();
        // }
    });

    // Function to call API endpoint
    async function callEndpoint(endpoint: ApiEndpoint) {
        $isLoading = true;
        $activeEndpoint = endpoint.name;
        $apiResponse = null;
        
        // Store the current group for this endpoint
        let currentGroup = null;
        for (const [group, endpoints] of Object.entries(groupedEndpoints)) {
            if (endpoints.includes(endpoint)) {
                currentGroup = group;
                break;
            }
        }
        
        try {
            const response = await endpoint.handler();
            $apiResponse = response;
        } catch (error: unknown) {
            $apiResponse = { error: error instanceof Error ? error.message : String(error) };
        } finally {
            $isLoading = false;
            
            // Collapse the accordion item after the API call completes
            if (currentGroup) {
                // Wait a short delay to ensure the response is displayed
                setTimeout(() => {
                    // If the current group is open, close it
                    if ($openAccordionItem === currentGroup) {
                        $openAccordionItem = null;
                    }
                }, 500); // Half-second delay
            }
        }
    }

    // Function to check if server functionality should be disabled
    function isServerDisabled(): boolean {
        return $simulationStore || !$serverStore.isConnected || $serverStore.hasNetworkError;
    }

    // Get appropriate message for disabled state
    function getDisabledMessage(): string {
        if ($simulationStore) {
            return "Server functionality is disabled in simulation mode.";
        } else if ($serverStore.hasNetworkError) {
            return `Connection error: ${$serverStore.error || 'Unknown error'}`;
        } else if (!$serverStore.isConnected) {
            return "Server is not connected. Please connect to the server first.";
        }
        return "";
    }
    
    // Handle accordion value change
    function handleAccordionValueChange(event: CustomEvent<string[]>) {
        const values = event.detail;
        $openAccordionItem = values.length > 0 ? values[0] : null;
    }
</script>

<div class="bg-muted/50 relative w-full flex h-full flex-col rounded-xl p-4">
    <div class="mb-4">
        <h3 class="text-lg font-medium">Server State</h3>
        <p class="text-sm text-muted-foreground">
            {#if $serverStore.isConnected && !$serverStore.hasNetworkError}
                Connected to server v{$serverStore.softwareVersion}
            {:else if $serverStore.hasNetworkError}
                Connection error: {$serverStore.error || 'Unknown error'}
            {:else}
                Not connected
            {/if}
        </p>
    </div>

    {#if isServerDisabled()}
        <Alert variant="destructive" class="mb-4">
            <AlertCircle class="h-4 w-4" />
            <AlertDescription>
                {getDisabledMessage()}
                {#if $simulationStore}
                    <div class="mt-2">
                        <p class="text-sm">Disable simulation mode in the Settings panel to use server functionality.</p>
                    </div>
                {:else}
                    <div class="mt-2">
                        <p class="text-sm">Go to the Settings panel to connect to the server.</p>
                    </div>
                {/if}
            </AlertDescription>
        </Alert>
    {/if}

    <div class={isServerDisabled() ? "opacity-50" : ""}>
        <Accordion.Root 
            class="space-y-4" 
            value={$openAccordionItem ? [$openAccordionItem] : []}
            on:valueChange={handleAccordionValueChange}
        >
            {#each Object.entries(groupedEndpoints) as [group, endpoints]}
                <Accordion.Item value={group}>
                    <Accordion.Trigger class="text-base font-medium">{group}</Accordion.Trigger>
                    <Accordion.Content>
                        <div class="space-y-4 mt-4">
                            {#each endpoints as endpoint}
                                {@const isActive = $activeEndpoint === endpoint.name}
                                <ApiTestCard 
                                    {endpoint}
                                    {isActive}
                                    isLoading={$isLoading}
                                    isDisabled={isServerDisabled()}
                                    apiResponse={isActive ? $apiResponse : null}
                                    onRunClick={callEndpoint}
                                />
                            {/each}
                        </div>
                    </Accordion.Content>
                </Accordion.Item>
            {/each}
        </Accordion.Root>
    </div>
</div>