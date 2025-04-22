<script lang="ts">
    import * as Card from '$lib/components/ui/card';
    import { Button } from '$lib/components/ui/button';
    import { Input } from '$lib/components/ui/input';
    import { Label } from '$lib/components/ui/label';
    import { Switch } from '$lib/components/ui/switch';
    import { serverStore } from '$lib/stores/server';
    import { writable, get } from 'svelte/store';
    import { networkService } from '$lib/services/network.service';
    import { systemService } from '$lib/services/system.service';
    import { AlertCircle, CheckCircle, XCircle } from 'lucide-svelte';

    // State for the splash screen
    const isConnecting = writable(false);
    const connectionError = writable<string | null>(null);
    const serverAddress = writable('localhost');
    const serverPort = writable('8000');
    const simulationMode = writable(false);

    // State for initialization actions
    const initNetworkStatus = writable<'idle' | 'loading' | 'success' | 'error'>('idle');
    const initAxesStatus = writable<'idle' | 'loading' | 'success' | 'error'>('idle');
    const initNetworkError = writable<string | null>(null);
    const initAxesError = writable<string | null>(null);

    // Visibility state
    export let visible = true;

    // Function to connect to server
    async function connectToServer() {
        $isConnecting = true;
        $connectionError = null;
        
        try {
            // In a real implementation, we would update the server URL here
            // For now, just use the checkConnection method
            await serverStore.checkConnection();
            
            if (!get(serverStore).isConnected) {
                throw new Error(get(serverStore).error || 'Failed to connect to server');
            }
            
            // Connection successful
            $connectionError = null;
        } catch (error: any) {
            $connectionError = error.message || 'Failed to connect to server';
        } finally {
            $isConnecting = false;
        }
    }

    // Function to initialize network
    async function initializeNetwork() {
        $initNetworkStatus = 'loading';
        $initNetworkError = null;
        
        try {
            const response = await networkService.initNetwork();
            
            if (!response.success) {
                throw new Error(response.error || 'Failed to initialize network');
            }
            
            $initNetworkStatus = 'success';
        } catch (error: any) {
            $initNetworkStatus = 'error';
            $initNetworkError = error.message || 'Failed to initialize network';
        }
    }

    // Function to initialize axes
    async function initializeAxes() {
        $initAxesStatus = 'loading';
        $initAxesError = null;
        
        try {
            const response = await networkService.initAxes();
            
            if (!response.success) {
                throw new Error(response.error || 'Failed to initialize axes');
            }
            
            $initAxesStatus = 'success';
        } catch (error: any) {
            $initAxesStatus = 'error';
            $initAxesError = error.message || 'Failed to initialize axes';
        }
    }

    // Function to close the splash screen
    function closeSplashScreen() {
        visible = false;
    }

    // Function to toggle simulation mode
    function toggleSimulationMode() {
        $simulationMode = !$simulationMode;
        // In a real implementation, we would update the server store
    }

    // Function to check if initialization actions are disabled
    function isInitDisabled() {
        return !get(serverStore).isConnected || get(serverStore).simulationMode;
    }

    // Function to check if axes initialization is disabled
    function isAxesInitDisabled() {
        return isInitDisabled() || $initNetworkStatus !== 'success';
    }

    // Function to check if close button should be enabled
    function isCloseEnabled() {
        // Enable close if in simulation mode or if all initialization steps are complete
        return $simulationMode || 
               ($initNetworkStatus === 'success' && $initAxesStatus === 'success');
    }
</script>

{#if visible}
<div class="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
    <Card.Root class="w-full max-w-2xl">
        <Card.Header class="text-center">
            <div class="mx-auto mb-4">
                <img src="/assets/Adeeb.svg" alt="Adeeb Logo" class="h-20 mx-auto" />
            </div>
            <Card.Title class="text-2xl">Welcome to Adeeb Robot Controller</Card.Title>
            <Card.Description class="text-muted-foreground">
                Configure your connection and initialize the robot system
            </Card.Description>
        </Card.Header>
        
        <Card.Content>
            <div class="space-y-6">
                <!-- Server Connection Section -->
                <div class="space-y-4">
                    <h3 class="text-lg font-medium">Server Connection</h3>
                    
                    <div class="grid grid-cols-2 gap-4">
                        <div class="space-y-2">
                            <Label for="server-address">Server Address</Label>
                            <Input 
                                id="server-address" 
                                bind:value={$serverAddress} 
                                placeholder="localhost" 
                                disabled={$isConnecting}
                            />
                        </div>
                        
                        <div class="space-y-2">
                            <Label for="server-port">Port</Label>
                            <Input 
                                id="server-port" 
                                bind:value={$serverPort} 
                                placeholder="8000" 
                                disabled={$isConnecting}
                            />
                        </div>
                    </div>
                    
                    <div class="flex items-center space-x-2">
                        <Switch 
                            id="simulation-mode" 
                            bind:checked={$simulationMode} 
                            onchange={toggleSimulationMode}
                            disabled={$isConnecting}
                        />
                        <Label for="simulation-mode">Simulation Mode</Label>
                    </div>
                    
                    {#if $connectionError}
                        <div class="flex items-center text-destructive text-sm">
                            <AlertCircle class="h-4 w-4 mr-2" />
                            {$connectionError}
                        </div>
                    {/if}
                    
                    <Button 
                        class="w-full" 
                        disabled={$isConnecting} 
                        on:click={connectToServer}
                    >
                        {#if $isConnecting}
                            <div class="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mr-2"></div>
                            Connecting...
                        {:else if get(serverStore).isConnected}
                            <CheckCircle class="h-4 w-4 mr-2" />
                            Connected (Server v{get(serverStore).softwareVersion})
                        {:else}
                            Connect
                        {/if}
                    </Button>
                </div>
                
                <!-- Initialization Section -->
                <div class="space-y-4">
                    <h3 class="text-lg font-medium">System Initialization</h3>
                    
                    <div class="space-y-3">
                        <div>
                            <Button 
                                variant="outline" 
                                class="w-full justify-between" 
                                disabled={isInitDisabled() || $initNetworkStatus === 'loading'}
                                on:click={initializeNetwork}
                            >
                                <span>Initialize Network</span>
                                {#if $initNetworkStatus === 'loading'}
                                    <div class="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                                {:else if $initNetworkStatus === 'success'}
                                    <CheckCircle class="h-4 w-4 text-success" />
                                {:else if $initNetworkStatus === 'error'}
                                    <XCircle class="h-4 w-4 text-destructive" />
                                {/if}
                            </Button>
                            
                            {#if $initNetworkError}
                                <div class="flex items-center text-destructive text-sm mt-1">
                                    <AlertCircle class="h-4 w-4 mr-2" />
                                    {$initNetworkError}
                                </div>
                            {/if}
                        </div>
                        
                        <div>
                            <Button 
                                variant="outline" 
                                class="w-full justify-between" 
                                disabled={isAxesInitDisabled() || $initAxesStatus === 'loading'}
                                on:click={initializeAxes}
                            >
                                <span>Initialize Axes</span>
                                {#if $initAxesStatus === 'loading'}
                                    <div class="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                                {:else if $initAxesStatus === 'success'}
                                    <CheckCircle class="h-4 w-4 text-success" />
                                {:else if $initAxesStatus === 'error'}
                                    <XCircle class="h-4 w-4 text-destructive" />
                                {/if}
                            </Button>
                            
                            {#if $initAxesError}
                                <div class="flex items-center text-destructive text-sm mt-1">
                                    <AlertCircle class="h-4 w-4 mr-2" />
                                    {$initAxesError}
                                </div>
                            {/if}
                        </div>
                    </div>
                </div>
            </div>
        </Card.Content>
        
        <Card.Footer>
            <Button 
                class="w-full" 
                variant={isCloseEnabled() ? "default" : "outline"}
                on:click={closeSplashScreen}
            >
                {isCloseEnabled() ? 'Start Using Robot Controller' : 'Skip Setup'}
            </Button>
        </Card.Footer>
    </Card.Root>
</div>
{/if}
