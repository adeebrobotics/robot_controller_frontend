<script lang="ts">
    import * as Accordion from '$lib/components/ui/accordion';
    import * as Card from '$lib/components/ui/card';
    import { Alert, AlertDescription } from '$lib/components/ui/alert';
    import { Button } from '$lib/components/ui/button/index.js';
    import { Badge } from '$lib/components/ui/badge/index.js';
    import { writable, get } from 'svelte/store';
    import { systemService } from '$lib/services/system.service';
    import { networkService } from '$lib/services/network.service';
    import { motionService } from '$lib/services/motion.service';
    import { conveyorService } from '$lib/services/conveyor.service';
    import { controller } from '$lib/stores/controller';
    import { serverStore } from '$lib/stores/server';
    import { onMount } from 'svelte';
    import { ChevronDown, ChevronUp, AlertCircle } from 'lucide-svelte';
    import { getServerInstance } from '$lib/api/server-init';

    // Store for API responses
    const apiResponse = writable<any>(null);
    const isLoading = writable(false);
    const activeEndpoint = writable<string | null>(null);
    const expandedCards = writable<Record<string, boolean>>({});
    const isSimulationMode = writable<boolean>(false);

    // Check connection on mount
    onMount(() => {
        serverStore.checkConnection();
        
        // Check if we're in simulation mode
        try {
            const server = getServerInstance();
            isSimulationMode.set(server.simulationMode);
        } catch (error) {
            // Server not initialized yet
            console.warn('Server not initialized yet');
        }
    });

    // Define API endpoints to test
    const apiEndpoints = [
        {
            name: 'Connect to Server',
            group: 'System',
            handler: async () => {
                await serverStore.checkConnection();
                return {
                    success: $serverStore.isConnected,
                    data: $serverStore.softwareVersion,
                    error: $serverStore.error
                };
            },
            payload: null // No payload for this operation
        },
        {
            name: 'Get Software Version',
            group: 'System',
            handler: () => systemService.getSoftwareVersion(),
            payload: null // No payload for this operation
        },
        {
            name: 'Get Configuration',
            group: 'System',
            handler: () => systemService.getConfiguration(),
            payload: null // No payload for this operation
        },
        {
            name: 'Initialize Network',
            group: 'Network',
            handler: () => networkService.initNetwork(),
            payload: {} // Empty payload for POST request
        },
        {
            name: 'Initialize Axes',
            group: 'Network',
            handler: () => networkService.initAxes(),
            payload: {} // Empty payload for POST request
        },
        {
            name: 'Request Operational Mode',
            group: 'Network',
            handler: () => networkService.requestOperational(),
            payload: {} // Empty payload for POST request
        },
        {
            name: 'Get Slave Count',
            group: 'Network',
            handler: () => networkService.getSlaveCount(),
            payload: null // No payload for this GET request
        },
        {
            name: 'Axis Servo On (Axis 0)',
            group: 'Motion',
            handler: () => motionService.axisServo(0, true),
            payload: { axs_idx: 0 }
        },
        {
            name: 'Move Axis (Axis 0)',
            group: 'Motion',
            handler: () => motionService.axisMoveToPosition(0, 45.0, 8),
            payload: { axs_idx: 0, end_pos: 45.0, prcn: 8 }
        },
        {
            name: 'Get Axis Position (Axis 0)',
            group: 'Motion',
            handler: () => motionService.axisGetPosition(0),
            payload: { axs_idx: 0 }
        },
        {
            name: 'Group Servo On (Group 0)',
            group: 'Motion',
            handler: () => motionService.groupServo(0, true),
            payload: { grp_idx: 0 }
        },
        {
            name: 'Move Group (Group 0)',
            group: 'Motion',
            handler: () => motionService.groupMoveToPosition(0, [0, 0, 700, 0], 'world', 8),
            payload: { grp_idx: 0, end_pos: [0, 0, 700, 0], coord_type: 'world', prcn: 8 }
        },
        {
            name: 'Get Group Position (Group 0)',
            group: 'Motion',
            handler: () => motionService.groupGetPosition(0),
            payload: { grp_idx: 0 }
        },
        {
            name: 'Set Conveyor Speed (Conveyor 0)',
            group: 'Conveyor',
            handler: () => conveyorService.setSpeed(0, 100),
            payload: { cnv_idx: 0, spd: 100 }
        }
    ];

    // Group endpoints by category
    const groupedEndpoints = apiEndpoints.reduce((acc, endpoint) => {
        if (!acc[endpoint.group]) {
            acc[endpoint.group] = [];
        }
        acc[endpoint.group].push(endpoint);
        return acc;
    }, {} as Record<string, typeof apiEndpoints>);

    // Function to toggle card expansion
    function toggleCardExpansion(endpointName: string) {
        expandedCards.update(cards => {
            cards[endpointName] = !cards[endpointName];
            return cards;
        });
    }

    // Function to call API endpoint
    async function callEndpoint(endpoint: typeof apiEndpoints[0]) {
        $isLoading = true;
        $activeEndpoint = endpoint.name;
        $apiResponse = null;
        
        try {
            const response = await endpoint.handler();
            $apiResponse = response;
        } catch (error: unknown) {
            $apiResponse = { error: error instanceof Error ? error.message : String(error) };
        } finally {
            $isLoading = false;
        }
    }

    // Function to get summary of payload
    function getPayloadSummary(payload: any): string {
        if (!payload) return 'No payload';
        
        const keys = Object.keys(payload);
        if (keys.length === 0) return 'Empty payload';
        
        // For arrays, show length
        if (Array.isArray(payload)) {
            return `Array[${payload.length}]`;
        }
        
        // For objects, show key count
        return `${keys.length} parameter${keys.length > 1 ? 's' : ''}`;
    }

    // Function to check if server functionality should be disabled
    function isServerDisabled(): boolean {
        return $isSimulationMode || !$serverStore.isConnected || !serverStore.isConnectionFresh();
    }

    // Get appropriate message for disabled state
    function getDisabledMessage(): string {
        if ($isSimulationMode) {
            return "Server functionality is disabled in simulation mode.";
        } else if (!$serverStore.isConnected) {
            return "Server is not connected. Please connect to the server first.";
        } else if (!serverStore.isConnectionFresh()) {
            return "Server connection is stale. Please reconnect to the server.";
        }
        return "";
    }
</script>

<div class="bg-muted/50 relative w-full flex h-full flex-col rounded-xl p-4">
    <div class="mb-4">
        <h3 class="text-lg font-medium">Server State</h3>
        <p class="text-sm text-muted-foreground">
            {#if $serverStore.isConnected && serverStore.isConnectionFresh()}
                Connected to server v{$serverStore.softwareVersion}
            {:else if $serverStore.hasNetworkError}
                Connection error: {$serverStore.error}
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
                {#if $isSimulationMode}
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

    <div class={isServerDisabled() ? "opacity-50 pointer-events-none" : ""}>
        <Accordion.Root class="space-y-4">
            {#each Object.entries(groupedEndpoints) as [group, endpoints]}
                <Accordion.Item value={group}>
                    <Accordion.Trigger class="text-base font-medium">{group}</Accordion.Trigger>
                    <Accordion.Content>
                        <div class="space-y-4 mt-4">
                            {#each endpoints as endpoint}
                                {@const isActive = $activeEndpoint === endpoint.name}
                                {@const isExpanded = $expandedCards[endpoint.name] || false}
                                <Card.Root>
                                    <Card.Header class="p-4">
                                        <div class="flex items-center justify-between">
                                            <div class="flex-1">
                                                <div class="flex items-center justify-between">
                                                    <div>
                                                        <Card.Title class="text-sm">{endpoint.name}</Card.Title>
                                                        {#if endpoint.payload}
                                                            <p class="text-xs text-muted-foreground mt-1">
                                                                {getPayloadSummary(endpoint.payload)}
                                                            </p>
                                                        {/if}
                                                    </div>
                                                    <div class="flex items-center space-x-2">
                                                        <Button 
                                                            variant="ghost" 
                                                            size="icon"
                                                            class="h-8 w-8"
                                                            on:click={() => toggleCardExpansion(endpoint.name)}
                                                            disabled={isServerDisabled()}
                                                        >
                                                            {#if isExpanded}
                                                                <ChevronUp class="h-4 w-4" />
                                                            {:else}
                                                                <ChevronDown class="h-4 w-4" />
                                                            {/if}
                                                        </Button>
                                                        <Button 
                                                            variant="outline" 
                                                            size="sm"
                                                            disabled={$isLoading || isServerDisabled()}
                                                            on:click={() => callEndpoint(endpoint)}
                                                        >
                                                            {#if $isLoading && isActive}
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

                                    {#if isExpanded && endpoint.payload}
                                        <Card.Content class="px-4 pb-2 pt-0">
                                            <div>
                                                <p class="text-xs font-medium mb-1 text-muted-foreground">Payload:</p>
                                                <pre class="bg-muted p-2 rounded text-xs overflow-auto">
{JSON.stringify(endpoint.payload, null, 2)}
                                                </pre>
                                            </div>
                                        </Card.Content>
                                    {/if}

                                    {#if $apiResponse && isActive}
                                        <Card.Content class="px-4 pb-4 {isExpanded && endpoint.payload ? 'pt-0' : 'pt-0'}">
                                            <div class="mt-2">
                                                <p class="text-xs font-medium mb-1 text-muted-foreground">Response:</p>
                                                <pre class="bg-muted p-2 rounded text-xs overflow-auto">
{JSON.stringify($apiResponse, null, 2)}
                                                </pre>
                                            </div>
                                        </Card.Content>
                                    {/if}
                                </Card.Root>
                            {/each}
                        </div>
                    </Accordion.Content>
                </Accordion.Item>
            {/each}
        </Accordion.Root>
    </div>
</div>