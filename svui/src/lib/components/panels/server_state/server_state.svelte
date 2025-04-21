<script lang="ts">
    import * as Accordion from '$lib/components/ui/accordion';
    import * as Card from '$lib/components/ui/card';
    import { Button } from '$lib/components/ui/button/index.js';
    import { Badge } from '$lib/components/ui/badge/index.js';
    import { writable } from 'svelte/store';
    import { systemService } from '$lib/services/system.service';
    import { networkService } from '$lib/services/network.service';
    import { motionService } from '$lib/services/motion.service';
    import { conveyorService } from '$lib/services/conveyor.service';
    import { controller } from '$lib/stores/controller';
    import { serverStore } from '$lib/stores/server';
    import { onMount } from 'svelte';

    // Store for API responses
    const apiResponse = writable<any>(null);
    const isLoading = writable(false);
    const activeEndpoint = writable<string | null>(null);

    // Check connection on mount
    onMount(() => {
        serverStore.checkConnection();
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
            }
        },
        {
            name: 'Get Software Version',
            group: 'System',
            handler: () => systemService.getSoftwareVersion()
        },
        {
            name: 'Get Configuration',
            group: 'System',
            handler: () => systemService.getConfiguration()
        },
        {
            name: 'Initialize Network',
            group: 'Network',
            handler: () => networkService.initNetwork()
        },
        {
            name: 'Initialize Axes',
            group: 'Network',
            handler: () => networkService.initAxes()
        },
        {
            name: 'Request Operational Mode',
            group: 'Network',
            handler: () => networkService.requestOperational()
        },
        {
            name: 'Get Slave Count',
            group: 'Network',
            handler: () => networkService.getSlaveCount()
        },
        {
            name: 'Axis Servo On (Axis 0)',
            group: 'Motion',
            handler: () => motionService.axisServo(0, true)
        },
        {
            name: 'Move Axis (Axis 0)',
            group: 'Motion',
            handler: () => motionService.axisMoveToPosition(0, 45.0, 8)
        },
        {
            name: 'Get Axis Position (Axis 0)',
            group: 'Motion',
            handler: () => motionService.axisGetPosition(0)
        },
        {
            name: 'Group Servo On (Group 0)',
            group: 'Motion',
            handler: () => motionService.groupServo(0, true)
        },
        {
            name: 'Move Group (Group 0)',
            group: 'Motion',
            handler: () => motionService.groupMoveToPosition(0, [0, 0, 700, 0], 'world', 8)
        },
        {
            name: 'Get Group Position (Group 0)',
            group: 'Motion',
            handler: () => motionService.groupGetPosition(0)
        },
        {
            name: 'Set Conveyor Speed (Conveyor 0)',
            group: 'Conveyor',
            handler: () => conveyorService.setSpeed(0, 100)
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

    <Accordion.Root class="space-y-4">
        {#each Object.entries(groupedEndpoints) as [group, endpoints]}
            <Accordion.Item value={group}>
                <Accordion.Trigger class="text-base font-medium">{group}</Accordion.Trigger>
                <Accordion.Content>
                    <div class="space-y-4 mt-4">
                        {#each endpoints as endpoint}
                            {@const isActive = $activeEndpoint === endpoint.name}
                            <Card.Root>
                                <Card.Header class="p-4">
                                    <div class="flex items-center justify-between">
                                        <div class="flex items-center space-x-2">
                                            <Card.Title class="text-sm">{endpoint.name}</Card.Title>
                                        </div>
                                        <Button 
                                            variant="outline" 
                                            size="sm"
                                            disabled={$isLoading}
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
                                </Card.Header>

                                {#if $apiResponse && isActive}
                                    <Card.Content class="px-4 pb-4">
                                        <div class="mt-2">
                                            <p class="text-sm font-medium mb-1">Response:</p>
                                            <pre class="bg-gray-100 p-2 rounded text-sm overflow-auto">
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