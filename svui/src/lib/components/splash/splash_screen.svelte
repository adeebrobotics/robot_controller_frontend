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
    import AdeebLogo from '$lib/assets/Adeeb.png';
    import { initServer, getServerInstance } from '$lib/api/server-init';
    import { logger } from '$lib/logger';
    import { controller } from '$lib/stores/controller';
    import defaultConfig from '$lib/data/default_config.json';

    // State for the splash screen
    const isConnecting = writable(false);
    const connectionError = writable<string | null>(null);
    const serverAddress = writable('localhost');
    const serverPort = writable('5000');
    const simulationMode = writable(false);

    // State for configuration and initialization actions
    const configStatus = writable<'idle' | 'loading' | 'success' | 'error'>('idle');
    const configError = writable<string | null>(null);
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
            // Initialize server with the provided configuration
            const serverUrl = `http://${$serverAddress}:${$serverPort}`;
            initServer({
                baseUrl: serverUrl,
                timeout: 5000,
                simulationMode: $simulationMode
            });
            
            logger.debug('Attempting to connect to server at:', serverUrl);
            
            // Check connection by getting software version
            const versionResponse = await systemService.getSoftwareVersion();
            
            if (!versionResponse.success) {
                throw new Error(versionResponse.error ? versionResponse.error.message || String(versionResponse.error) : 'Failed to connect to server');
            }
            
            // Update server store to reflect connection
            await serverStore.checkConnection();
            
            if (!get(serverStore).isConnected) {
                throw new Error(get(serverStore).error || 'Failed to connect to server');
            }
            
            // Connection successful
            $connectionError = null;
            logger.info('Connected to server successfully');
        } catch (error: any) {
            $connectionError = error.message || 'Failed to connect to server';
            logger.error('Connection error:', error);
        } finally {
            $isConnecting = false;
        }
    }

    // Function to read configuration
    async function readConfiguration() {
        $configStatus = 'loading';
        $configError = null;
        
        try {
            if ($simulationMode) {
                // In simulation mode, use the default controller configuration
                logger.info('Using default configuration in simulation mode');
                controller.set(defaultConfig);
                $configStatus = 'success';
            } else {
                // In online mode, fetch configuration from the server
                logger.info('Fetching configuration from server');
                const response = await systemService.getConfiguration();
                
                if (!response.success) {
                    throw new Error(response.error ? response.error.message || String(response.error) : 'Failed to read configuration');
                }
                
                logger.info('Configuration loaded successfully');
                $configStatus = 'success';
            }
        } catch (error: any) {
            $configStatus = 'error';
            $configError = error.message || 'Failed to read configuration';
            logger.error('Configuration error:', error);
        }
    }

    // Function to initialize network
    async function initializeNetwork() {
        $initNetworkStatus = 'loading';
        $initNetworkError = null;
        
        try {
            const response = await networkService.initNetwork();
            
            if (!response.success) {
                throw new Error(response.error ? response.error.message || String(response.error) : 'Failed to initialize network');
            }
            
            $initNetworkStatus = 'success';
            logger.info('Network initialized successfully');
        } catch (error: any) {
            $initNetworkStatus = 'error';
            $initNetworkError = error.message || 'Failed to initialize network';
            logger.error('Network initialization error:', error);
        }
    }

    // Function to initialize axes
    async function initializeAxes() {
        $initAxesStatus = 'loading';
        $initAxesError = null;
        
        try {
            const response = await networkService.initAxes();
            
            if (!response.success) {
                throw new Error(response.error ? response.error.message || String(response.error) : 'Failed to initialize axes');
            }
            
            $initAxesStatus = 'success';
            logger.info('Axes initialized successfully');
        } catch (error: any) {
            $initAxesStatus = 'error';
            $initAxesError = error.message || 'Failed to initialize axes';
            logger.error('Axes initialization error:', error);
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

    // Function to check if configuration is disabled
    function isConfigDisabled() {
        return !get(serverStore).isConnected && !$simulationMode;
    }

    // Function to check if initialization actions are disabled
    function isInitDisabled() {
        return (!get(serverStore).isConnected && !$simulationMode) || $configStatus !== 'success';
    }

    // Function to check if axes initialization is disabled
    function isAxesInitDisabled() {
        return isInitDisabled() || $initNetworkStatus !== 'success';
    }

    // Function to check if close button should be enabled
    function isCloseEnabled() {
        // Enable close if in simulation mode with config loaded or if all initialization steps are complete
        return ($simulationMode && $configStatus === 'success') || 
               ($initNetworkStatus === 'success' && $initAxesStatus === 'success');
    }
</script>

{#if visible}
<div class="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
    <Card.Root class="w-full max-w-2xl">
        <Card.Header>
            <div class="flex items-center">
                <img src={AdeebLogo} alt="Adeeb Logo" class="h-12 mr-4" />
                <div>
                    <Card.Title class="text-2xl">Welcome to Adeeb Robot Controller</Card.Title>
                    <Card.Description class="text-muted-foreground">
                        Configure your connection and initialize the robot system
                    </Card.Description>
                </div>
            </div>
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
                                placeholder="5000" 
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
                
                <!-- Configuration Section -->
                <div class="space-y-4">
                    <h3 class="text-lg font-medium">Configuration</h3>
                    
                    <div>
                        <Button 
                            variant="outline" 
                            class="w-full justify-between" 
                            disabled={isConfigDisabled() || $configStatus === 'loading'}
                            on:click={readConfiguration}
                        >
                            <span>{$simulationMode ? 'Use Default Configuration' : 'Read Configuration'}</span>
                            {#if $configStatus === 'loading'}
                                <div class="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                            {:else if $configStatus === 'success'}
                                <CheckCircle class="h-4 w-4 text-success" />
                            {:else if $configStatus === 'error'}
                                <XCircle class="h-4 w-4 text-destructive" />
                            {/if}
                        </Button>
                        
                        {#if $configError}
                            <div class="flex items-center text-destructive text-sm mt-1">
                                <AlertCircle class="h-4 w-4 mr-2" />
                                {$configError}
                            </div>
                        {/if}
                    </div>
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
