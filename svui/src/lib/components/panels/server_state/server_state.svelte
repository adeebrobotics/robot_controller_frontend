<script lang="ts">
    import * as Accordion from '$lib/components/ui/accordion';
    import * as Card from '$lib/components/ui/card';
    import { Button } from '$lib/components/ui/button/index.js';
    import { writable } from 'svelte/store';
    import { Badge } from '$lib/components/ui/badge/index.js';
    import { getApiCalls, type ApiCall } from '$lib/services/doc_api';

    // Get API calls from the documentation service
    const apiCalls = getApiCalls();

    // Store for API responses
    const apiResponse = writable(null);
    const isLoading = writable(false);
    const activeApiCall = writable<ApiCall | null>(null);

    // Function to simulate API call
    function runApiCall(apiCall: ApiCall) {
        $isLoading = true;
        $activeApiCall = apiCall;
        $apiResponse = null;
        
        // Simulate network delay
        setTimeout(() => {
            $apiResponse = apiCall.expectedResponse;
            $isLoading = false;
        }, 1000);
    }
</script>

<div class="bg-muted/50 relative w-full flex h-full flex-col rounded-xl p-4">
    <div class="mb-4">
        <h3 class="text-lg font-medium">Server State</h3>
        <p class="text-sm text-muted-foreground">Monitor and interact with the robot server</p>
    </div>

    <Accordion.Root>
        <Accordion.Item value="state">
            <Accordion.Trigger>State</Accordion.Trigger>
            <Accordion.Content>
                <div class="grid grid-cols-2 gap-4 mt-2">
                    <Card.Root class="p-4">
                        <Card.Header class="pb-2">
                            <Card.Title class="text-sm">Server Status</Card.Title>
                        </Card.Header>
                        <Card.Content>
                            <div class="flex items-center">
                                <div class="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
                                <span>Online</span>
                            </div>
                        </Card.Content>
                    </Card.Root>
                    
                    <Card.Root class="p-4">
                        <Card.Header class="pb-2">
                            <Card.Title class="text-sm">Active Connections</Card.Title>
                        </Card.Header>
                        <Card.Content>
                            <span class="text-2xl font-bold">3</span>
                        </Card.Content>
                    </Card.Root>
                    
                    <Card.Root class="p-4">
                        <Card.Header class="pb-2">
                            <Card.Title class="text-sm">Uptime</Card.Title>
                        </Card.Header>
                        <Card.Content>
                            <span>3d 7h 22m</span>
                        </Card.Content>
                    </Card.Root>
                    
                    <Card.Root class="p-4">
                        <Card.Header class="pb-2">
                            <Card.Title class="text-sm">Last Error</Card.Title>
                        </Card.Header>
                        <Card.Content>
                            <span class="text-xs text-muted-foreground">None</span>
                        </Card.Content>
                    </Card.Root>
                </div>
            </Accordion.Content>
        </Accordion.Item>
        
        <Accordion.Item value="api">
            <Accordion.Trigger>API</Accordion.Trigger>
            <Accordion.Content>
                <div class="space-y-6 mt-2">
                    {#each apiCalls as apiCall}
                        {@const isExpanded = $activeApiCall === apiCall}
                        <div class="border rounded-md">
                            <div class="flex items-center justify-between p-3 bg-white">
                                <div class="flex items-center space-x-3">
                                    <span class="font-mono text-sm font-medium">{apiCall.endpoint}</span>
                                    {#if apiCall.method === 'GET'}
                                        <Badge variant="outline" class="bg-green-50 text-green-700 border-green-200">
                                            <span>GET</span>
                                        </Badge>
                                    {:else}
                                        <Badge variant="outline" class="bg-yellow-50 text-yellow-700 border-yellow-200">
                                            <span>POST</span>
                                        </Badge>
                                    {/if}
                                </div>
                                <div class="flex items-center space-x-2">
                                    <Button 
                                        variant="outline" 
                                        size="sm"
                                        class="border border-gray-200 bg-gray-50 hover:bg-gray-100"
                                        on:click={() => runApiCall(apiCall)}
                                    >
                                        RUN
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        class="p-1"
                                        on:click={() => $activeApiCall = isExpanded ? null : apiCall}
                                    >
                                        {#if isExpanded}
                                            <span>▲</span>
                                        {:else}
                                            <span>▼</span>
                                        {/if}
                                    </Button>
                                </div>
                            </div>
                            
                            {#if isExpanded}
                                <div class="p-3 border-t bg-gray-50">
                                    <div>
                                        <p class="text-sm text-gray-500 mb-2">{apiCall.name}</p>
                                        <div class="mb-2">
                                            <p class="text-sm font-medium mb-1">Payload:</p>
                                            <pre class="bg-gray-100 p-2 rounded text-sm overflow-auto">
{JSON.stringify(apiCall.payload, null, 2)}
                                            </pre>
                                        </div>
                                        
                                        {#if $apiResponse && $activeApiCall === apiCall && !$isLoading}
                                            <div class="mt-4">
                                                <p class="text-sm font-medium mb-1">Response:</p>
                                                <pre class="bg-gray-100 p-2 rounded text-sm overflow-auto">
{JSON.stringify($apiResponse, null, 2)}
                                                </pre>
                                            </div>
                                        {:else if $isLoading && $activeApiCall === apiCall}
                                            <div class="flex justify-center items-center py-4">
                                                <div class="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                                            </div>
                                        {/if}
                                    </div>
                                </div>
                            {/if}
                        </div>
                    {/each}
                </div>
            </Accordion.Content>
        </Accordion.Item>
    </Accordion.Root>
</div>