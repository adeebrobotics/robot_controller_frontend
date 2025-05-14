<script lang="ts">
    import * as Card from '$lib/components/ui/card';
    import { Button } from '$lib/components/ui/button';
    import { Input } from '$lib/components/ui/input';
    import { Label } from '$lib/components/ui/label';
    import { Switch } from '$lib/components/ui/switch';
    import { serverStore, isSimulationModeActive, isConnected } from '$lib/stores/server';
    import { writable, get } from 'svelte/store';
    import { systemService } from '$lib/services/system.service';
    import { AlertCircle, CheckCircle, XCircle } from 'lucide-svelte';
    import AdeebLogo from '$lib/assets/Adeeb.png';
    import { initServer } from '$lib/api/server-init';
    import { logger } from '$lib/logger';
    import { controller } from '$lib/stores/controller';
    import defaultConfig from '$lib/data/default_config.json';
    import { 
        initializeApplication, 
        getInitStatus, 
        InitStatus 
    } from '$lib/services/app-initializer';

    // State for the splash screen using Svelte 5 runes
    let serverAddress = $state('localhost');
    let serverPort = $state('5000');
    
    // New consolidated state for initialization phases
    let initializationPhase = $state<'idle' | 'connecting' | 'loadingConfig' | 'initializingNetwork' | 'initializingAxes' | 'ready' | 'error'>('idle');
    let initializationError = $state<string | null>(null);
    let visible = $state(true);

    // Using derived values for UI state
    const isConfigDisabled = $derived(!get(isConnected) && !get(isSimulationModeActive));
    
    const isInitDisabled = $derived((!get(isConnected) && !get(isSimulationModeActive)) || 
                             (initializationPhase === 'error'));
    
    const isAxesInitDisabled = $derived(isInitDisabled || 
                                 !['initializingNetwork', 'initializingAxes', 'ready'].includes(initializationPhase));
    
    const isCloseEnabled = $derived((get(isSimulationModeActive) && 
                             ['loadingConfig', 'initializingNetwork', 'initializingAxes', 'ready'].includes(initializationPhase)) ||
                             initializationPhase === 'ready');
                             
    const connectButtonText = $derived(initializationPhase === 'connecting' 
                                ? 'Connecting...' 
                                : get(isConnected) 
                                    ? `Connected (Server v${get(serverStore).softwareVersion})` 
                                    : 'Connect');

    // Function to connect to server - leveraging server store functionality
    async function connectToServer() {
        initializationPhase = 'connecting';
        initializationError = null;
        
        try {
            // Initialize the server configuration
            const serverUrl = `http://${serverAddress}:${serverPort}`;
            initServer({
                baseUrl: serverUrl,
                timeout: 5000,
                simulationMode: get(isSimulationModeActive)
            });
            
            logger.debug('Initializing server connection:', serverUrl);
            
            // Use serverStore to manage the connection
            // This notifies the store of our connection details
            serverStore.setConnectionInitiated(serverAddress, serverPort);
            
            // Use the server store's checkConnection method to update connection state
            await serverStore.checkConnection();
            
            // Check if the connection was successful
            if (!get(isConnected)) {
                throw new Error(get(serverStore).error || 'Failed to connect to server');
            }
            
            // Connection successful
            logger.info('Server connection established');
            initializationPhase = 'idle';
            return true;
        } catch (error: any) {
            initializationError = error.message || 'Failed to connect to server';
            initializationPhase = 'error';
            logger.error('Connection error:', error);
            return false;
        }
    }

    // Function to read configuration using app initializer
    async function readConfiguration() {
        initializationPhase = 'loadingConfig';
        initializationError = null;
        
        try {
            if (get(isSimulationModeActive)) {
                // In simulation mode, use the default controller configuration
                logger.info('Using default configuration in simulation mode');
                controller.set(defaultConfig as any);
            } else {
                // In online mode, fetch configuration from the server
                logger.info('Fetching configuration from server');
                const response = await systemService.getConfiguration();
                
                if (!response.success) {
                    throw new Error('Failed to read configuration');
                }
                
                // Update the controller store with the fetched configuration
                if (response.data) {
                    controller.set(response.data);
                } else {
                    throw new Error('No configuration data received');
                }
                
                logger.info('Configuration loaded successfully');
            }
        } catch (error: any) {
            initializationError = error.message || 'Failed to read configuration';
            initializationPhase = 'error';
            logger.error('Configuration error:', error);
            return false;
        }
        
        return true;
    }

    // Function to initialize network
    async function initializeNetwork() {
        initializationPhase = 'initializingNetwork';
        initializationError = null;
        
        try {
            const response = await systemService.initNetwork();
            
            if (!response.success) {
                throw new Error('Failed to initialize network');
            }
            
            logger.info('Network initialized successfully');
        } catch (error: any) {
            initializationError = error.message || 'Failed to initialize network';
            initializationPhase = 'error';
            logger.error('Network initialization error:', error);
            return false;
        }
        
        return true;
    }

    // Function to initialize axes
    async function initializeAxes() {
        initializationPhase = 'initializingAxes';
        initializationError = null;
        
        try {
            const response = await systemService.initAxes();
            
            if (!response.success) {
                throw new Error('Failed to initialize axes');
            }
            
            logger.info('Axes initialized successfully');
            initializationPhase = 'ready';
        } catch (error: any) {
            initializationError = error.message || 'Failed to initialize axes';
            initializationPhase = 'error';
            logger.error('Axes initialization error:', error);
            return false;
        }
        
        return true;
    }

    // Function to initialize the entire application at once
    async function initializeFullApplication() {
        initializationPhase = 'connecting';
        initializationError = null;
        
        try {
            // Call the centralized initializer with our configuration
            const success = await initializeApplication({
                serverUrl: serverAddress,
                serverPort: serverPort,
                simulationMode: get(isSimulationModeActive)
            });
            
            if (!success) {
                // Get detailed status information
                const { status, error } = getInitStatus();
                
                // Map app initializer states to our component states
                switch (status) {
                    case InitStatus.ServerConnecting:
                        initializationPhase = 'connecting';
                        break;
                    case InitStatus.LoadingConfiguration:
                        initializationPhase = 'loadingConfig';
                        break;
                    case InitStatus.InitializingModels:
                    case InitStatus.InitializingServices:
                        initializationPhase = 'initializingAxes';
                        break;
                    default:
                        initializationPhase = 'error';
                }
                
                throw error || new Error('Failed to initialize application');
            }
            
            logger.info('Application fully initialized');
            initializationPhase = 'ready';
        } catch (error: any) {
            initializationError = error.message || 'Failed to initialize application';
            initializationPhase = 'error';
            logger.error('Application initialization error:', error);
            return false;
        }
        
        return true;
    }

    // Function to close the splash screen
    function closeSplashScreen() {
        visible = false;
    }

    // Function to toggle simulation mode
    function toggleSimulationMode(active: boolean) {
        serverStore.setSimulationMode(active);
    }

</script>

{#if visible}
<div class="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
    <!-- Debug information that persists -->
    <div class="fixed top-4 right-4 bg-black/80 text-white p-2 rounded text-xs z-50 max-w-xs">
        isConnected: {get(isConnected)}<br>
        simulation: {get(isSimulationModeActive)}<br>
        phase: {initializationPhase}<br>
        storeConnected: {get(serverStore).isConnected}
    </div>
    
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
                                        
                    <div class="flex items-center space-x-2">
                        <Switch
                            id="simulation-mode"
                            checked={get(isSimulationModeActive)}
                            onCheckedChange={toggleSimulationMode}
                            disabled={initializationPhase === 'connecting'}
                        />
                        <Label for="simulation-mode">Simulation Mode</Label>
                    </div>
                    
                    <div class="grid grid-cols-2 gap-4">
                        <div class="space-y-2">
                            <Label for="server-address">Server Address</Label>
                            <Input 
                                id="server-address" 
                                bind:value={serverAddress} 
                                placeholder="localhost" 
                                disabled={initializationPhase === 'connecting' || get(isSimulationModeActive)}
                            />
                        </div>
                        
                        <div class="space-y-2">
                            <Label for="server-port">Port</Label>
                            <Input 
                                id="server-port" 
                                bind:value={serverPort} 
                                placeholder="5000" 
                                disabled={initializationPhase === 'connecting' || get(isSimulationModeActive)}
                            />
                        </div>
                    </div>

                    
                    {#if initializationPhase === 'error' && initializationError}
                        <div class="flex items-center text-destructive text-sm">
                            <AlertCircle class="h-4 w-4 mr-2" />
                            {initializationError}
                        </div>
                    {/if}
                    
                    <Button
                        class="w-full"
                        disabled={initializationPhase === 'connecting' || get(isSimulationModeActive)}
                        on:click={connectToServer}
                    >
                        {#if initializationPhase === 'connecting'}
                            <div class="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mr-2"></div>
                            {connectButtonText}
                        {:else if get(isConnected)}
                            <CheckCircle class="h-4 w-4 mr-2" />
                            {connectButtonText}
                        {:else}
                            {connectButtonText}
                        {/if}
                    </Button>
                </div>
                
                <!-- Quick Initialize Section -->
                <div class="space-y-4">
                    <h3 class="text-lg font-medium">Quick Initialize</h3>
                    <Button
                        class="w-full"
                        disabled={!get(isConnected) && !get(isSimulationModeActive)}
                        on:click={initializeFullApplication}
                    >
                        {#if initializationPhase === 'connecting' || initializationPhase === 'loadingConfig' || initializationPhase === 'initializingNetwork' || initializationPhase === 'initializingAxes'}
                            <div class="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mr-2"></div>
                            Initialize All
                        {:else if initializationPhase === 'ready'}
                            <CheckCircle class="h-4 w-4 mr-2" />
                            Initialized
                        {:else}
                            Initialize All
                        {/if}
                    </Button>
                    <div class="text-sm text-muted-foreground">
                        Automatically complete all initialization steps at once
                    </div>
                </div>
                
                <!-- Advanced Configuration Section -->
                <div class="space-y-4">
                    <div class="flex items-center justify-between">
                        <h3 class="text-lg font-medium">Advanced Configuration</h3>
                        <span class="text-xs text-muted-foreground">Step-by-step initialization</span>
                    </div>
                    
                    <div>
                        <Button
                            variant="outline"
                            class="w-full justify-between"
                            disabled={isConfigDisabled || initializationPhase === 'loadingConfig'}
                            on:click={readConfiguration}
                        >
                            <span>{get(isSimulationModeActive) ? 'Use Default Configuration' : 'Read Configuration'}</span>
                            {#if initializationPhase === 'loadingConfig'}
                                <div class="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                            {:else if ['initializingNetwork', 'initializingAxes', 'ready'].includes(initializationPhase)}
                                <CheckCircle class="h-4 w-4 text-success" />
                            {:else if initializationPhase === 'error'}
                                <XCircle class="h-4 w-4 text-destructive" />
                            {/if}
                        </Button>
                        
                        {#if initializationPhase === 'error' && initializationError}
                            <div class="flex items-center text-destructive text-sm mt-1">
                                <AlertCircle class="h-4 w-4 mr-2" />
                                {initializationError}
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
                                disabled={isInitDisabled || initializationPhase === 'initializingNetwork'}
                                on:click={initializeNetwork}
                            >
                                <span>Initialize Network</span>
                                {#if initializationPhase === 'initializingNetwork'}
                                    <div class="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                                {:else if ['initializingAxes', 'ready'].includes(initializationPhase)}
                                    <CheckCircle class="h-4 w-4 text-success" />
                                {:else if initializationPhase === 'error'}
                                    <XCircle class="h-4 w-4 text-destructive" />
                                {/if}
                            </Button>
                        </div>
                        
                        <div>
                            <Button
                                variant="outline"
                                class="w-full justify-between"
                                disabled={isAxesInitDisabled || initializationPhase === 'initializingAxes'}
                                on:click={initializeAxes}
                            >
                                <span>Initialize Axes</span>
                                {#if initializationPhase === 'initializingAxes'}
                                    <div class="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                                {:else if initializationPhase === 'ready'}
                                    <CheckCircle class="h-4 w-4 text-success" />
                                {:else if initializationPhase === 'error'}
                                    <XCircle class="h-4 w-4 text-destructive" />
                                {/if}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </Card.Content>
        
        <Card.Footer>
            <Button 
                class="w-full" 
                variant={isCloseEnabled ? "default" : "outline"}
                on:click={closeSplashScreen}
            >
            {#if get(isSimulationModeActive)}
                Start Simulation
            {:else if isCloseEnabled}
                Start Using Robot Controller
            {:else}
                Skip Setup
            {/if}
            </Button>
        </Card.Footer>
    </Card.Root>
</div>
{/if}
