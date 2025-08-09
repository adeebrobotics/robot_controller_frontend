<script lang="ts">
    import * as Accordion from '$lib/components/ui/accordion';
    import { Alert, AlertDescription } from '$lib/components/ui/alert';
    import { connection, isSimulationMode } from '$lib/stores/system/index.svelte';
    import { onMount } from 'svelte';
    import { AlertCircle } from '@lucide/svelte';
    import { apiEndpoints, getGroupedEndpoints, type ApiEndpoint } from '$lib/config/api-endpoints';
    import ApiTestCard from './api-test-card.svelte';
    import ApiLogCard from './api-log-card.svelte';

    // Store for API responses
    let apiResponse = $state<any>(null);
    let isLoading = $state(false);
    let activeEndpoint = $state<string | null>(null);
    
    // Track the currently open accordion item
    let openAccordionItem = $state<string | null>(null);
    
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
        isLoading = true;
        activeEndpoint = endpoint.name;
        apiResponse = null;
        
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
            apiResponse = response;
        } catch (error: unknown) {
            apiResponse = { error: error instanceof Error ? error.message : String(error) };
        } finally {
            isLoading = false;
            
            // Collapse the accordion item after the API call completes
            if (currentGroup) {
                // Wait a short delay to ensure the response is displayed
                setTimeout(() => {
                    // If the current group is open, close it
                    if (openAccordionItem === currentGroup) {
                        openAccordionItem = null;
                    }
                }, 500); // Half-second delay
            }
        }
    }

    // Function to check if server functionality should be disabled
    function isDisconnected(): boolean {
        return isSimulationMode() || !connection.isConnected() || connection.connectionError() !== null;
    }

    // Get appropriate message for disabled state
    function getDisabledMessage(): string {
        if (isSimulationMode()) {
            return "Server functionality is disabled in simulation mode.";
        } else if (connection.connectionError()) {
            return `Connection error: ${connection.connectionError()}`;
        } else if (!connection.isConnected()) {
            return "Server is not connected. Please connect to the server first.";
        }
        return "";
    }
    
    // Track accordion values
    let accordionValues = $state<string[]>([]);
    
    // Update openAccordionItem when accordionValues changes
    $effect(() => {
        openAccordionItem = accordionValues.length > 0 ? accordionValues[0] : null;
    });
</script>

<div class="bg-muted/50 relative w-full flex h-full flex-col rounded-xl p-4">
    <div class="mb-4">
        <h3 class="text-lg font-medium">Server State</h3>
        <p class="text-sm text-muted-foreground">
            {#if connection.isConnected() && !connection.connectionError()}
                Connected to server v{connection.softwareVersion()}
            {:else if connection.connectionError()}
                Connection error: {connection.connectionError()}
            {:else}
                Not connected
            {/if}
        </p>
    </div>

    {#if isDisconnected()}
        <Alert variant="destructive" class="mb-4">
            <AlertCircle class="h-4 w-4" />
            <AlertDescription>
                {getDisabledMessage()}
                {#if isSimulationMode()}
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

    <!-- API Activity Log Card -->
    <div class="mb-4">
        <ApiLogCard />
    </div>

    <div class={isDisconnected() ? "opacity-50" : ""}>
        <Accordion.Root 
            class="space-y-4" 
            type="multiple"
            bind:value={accordionValues}
        >
            {#each Object.entries(groupedEndpoints) as [group, endpoints]}
                <Accordion.Item value={group}>
                    <Accordion.Trigger class="text-base font-medium">{group}</Accordion.Trigger>
                    <Accordion.Content>
                        <div class="space-y-4 mt-4">
                            {#each endpoints as endpoint}
                                {@const isActive = accordionValues.includes(endpoint.name)}
                                <ApiTestCard 
                                    {endpoint}
                                    {isActive}
                                    isLoading={isLoading}
                                    isDisabled={isDisconnected()}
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