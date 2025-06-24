<script lang="ts">
    import * as Card from '$lib/components/ui/card';
    import { Button } from '$lib/components/ui/button';
    import { Input } from '$lib/components/ui/input';
    import { Label } from '$lib/components/ui/label';
    import { Switch } from '$lib/components/ui/switch';
    import { systemStore } from '$lib/stores/system';
    import { writable, get } from 'svelte/store';
    import { systemService } from '$lib/services/system.service';
    import { AlertCircle, CheckCircle, XCircle, AlertTriangle } from '@lucide/svelte';
    import AdeebLogo from '$lib/assets/Adeeb.png';
    import { initServer } from '$lib/api/server';
    import { logger } from '$lib/utils/logger';
    import { controller } from '$lib/stores/controller';
    import { robotStore } from '$lib/stores/sim3d';

    // Props
    let { visible = true, onclose } = $props();
    
    // State for the splash screen using Svelte 5 runes
    let serverAddress = $state('localhost');
    let serverPort = $state('5000');
    
    // Operation states
    let isConnecting = $state(false);
    let isLoadingConfig = $state(false);
    let isInitializingNetwork = $state(false);
    let isInitializingAxes = $state(false);
    let currentError = $state<string | null>(null);
    let networkError = $state<string | null>(null);
    let axesError = $state<string | null>(null);
    
    // Store state proxies
    let simulationMode = $state(false);
    let connected = $state(false);
    let configLoaded = $state(false);
    let networkInitialized = $state(false);
    let axesInitialized = $state(false);
    let serverReady = $state(false);
    let softwareVersion = $state<string | null>(null);
    let storeConnectionError = $state<string | null>(null);
    
    // Keep proxies in sync with store values using direct subscriptions
    import { onMount, onDestroy } from 'svelte';
    
    let unsubscribeSimulationMode: (() => void) | null = null;
    let unsubscribeConnected: (() => void) | null = null;
    let unsubscribeController: (() => void) | null = null;
    let unsubscribeServerStore: (() => void) | null = null;

    // Simple error tracking
    let configError = $state<string | null>(null);

    onMount(() => {
        // Subscribe to store changes and update local state
        // Simulation mode is now managed by systemStore
        simulationMode = get(systemStore).isSimulationMode;
        
        // Subscribe to systemStore for connection status
        connected = get(systemStore).isConnected;
        
        unsubscribeController = controller.subscribe(value => {
            configLoaded = value.configuration !== null;
            // Store the error message for display
            configError = value.configurationError;
        });
        
        unsubscribeServerStore = systemStore.subscribe(value => {
            networkInitialized = value.isNetworkInitialized;
            axesInitialized = value.isAxesInitialized;
            serverReady = value.isNetworkInitialized && value.isAxesInitialized;
            simulationMode = value.isSimulationMode;
            softwareVersion = value.softwareVersion;
            
            // Update currentError if there's a connection error in the store
            if (value.connectionError) {
                currentError = value.connectionError;
            }
        });
    });
    
    onDestroy(() => {
        // Clean up subscriptions
        // No need to unsubscribe from simulation mode and connected as we're not subscribing anymore
        if (unsubscribeController) unsubscribeController();
        if (unsubscribeServerStore) unsubscribeServerStore();
    });

    // Derived UI states using local proxies
    const canConnect = $derived(!simulationMode && !isConnecting);
    const canLoadConfig = $derived((simulationMode || connected) && !isLoadingConfig);
    const canInitNetwork = $derived(connected && configLoaded && !networkInitialized && !isInitializingNetwork);
    const canInitAxes = $derived(connected && networkInitialized && !axesInitialized && !isInitializingAxes);
    const canClose = $derived((simulationMode && configLoaded) || serverReady);
    
    const connectButtonText = $derived(isConnecting 
        ? 'Connecting...' 
        : connected 
            ? `Connected (Server v${softwareVersion})` 
            : 'Connect');

    // Function to connect to server
    async function connectToServer() {
        currentError = null;
        isConnecting = true;
        
        try {
            // Initialize server with the provided configuration
            const serverUrl = `http://${serverAddress}:${serverPort}`;
            initServer({
                baseUrl: serverUrl,
                timeout: 5000,
                simulationMode: get(systemStore).isSimulationMode
            });
            
            logger.debug('Attempting to connect to server at:', serverUrl);
            
            // Set connection details in systemStore and handle connection
            systemStore.update(state => ({
                ...state,
                serverAddress,
                serverPort
            }));
            await systemStore.checkConnection();
            
            if (!get(systemStore).isConnected) {
                throw new Error(get(systemStore).connectionError || 'Failed to connect to server');
            }
            
            // Connection successful
            logger.info('Connected to server successfully');
        } catch (error: any) {
            currentError = error.message || 'Failed to connect to server';
            console.log('Setting currentError to:', currentError);
            logger.error('Connection error:', error);
        } finally {
            isConnecting = false;
        }
    }

    // Function to read configuration
    async function readConfiguration() {
        console.log("readConfiguration called");
        currentError = null;
        configError = null;
        isLoadingConfig = true;
        
        try {
            if (simulationMode) {
                // In simulation mode, use the default controller configuration
                logger.info('Using default configuration in simulation mode');
                controller.loadDefaultConfig();
            } else {
                // In online mode, fetch configuration from the server
                logger.info('Fetching configuration from server');
                await controller.loadFromServer();
            }
            
            logger.info('Configuration loaded successfully');
        } catch (error: any) {
            currentError = error.message || 'Failed to read configuration';
            logger.error('Configuration error:', error);
        } finally {
            isLoadingConfig = false;
        }
    }

    // Function to initialize network
    async function initializeNetwork() {
        currentError = null;
        networkError = null;
        isInitializingNetwork = true;
        
        try {
            const response = await systemService.initNetwork();
            
            if (!response.success) {
                throw new Error('Failed to initialize network');
            }
            
            // Update server store with network initialization status
            systemStore.update(state => ({ ...state, isNetworkInitialized: true }));
            logger.info('Network initialized successfully');
        } catch (error: any) {
            const errorMsg = error.message || 'Failed to initialize network';
            networkError = errorMsg;
            currentError = errorMsg;
            systemStore.update(state => ({ ...state, serverSystemError: errorMsg }));
            logger.error('Network initialization error:', error);
        } finally {
            isInitializingNetwork = false;
        }
    }

    // Function to initialize axes
    async function initializeAxes() {
        currentError = null;
        axesError = null;
        isInitializingAxes = true;
        
        try {
            const response = await systemService.initAxes();
            
            if (!response.success) {
                throw new Error('Failed to initialize axes');
            }
            
            // Update server store with axes initialization status
            systemStore.update(state => ({ ...state, isAxesInitialized: true }));
            logger.info('Axes initialized successfully');
        } catch (error: any) {
            const errorMsg = error.message || 'Failed to initialize axes';
            axesError = errorMsg;
            currentError = errorMsg;
            systemStore.update(state => ({ ...state, serverSystemError: errorMsg }));
            logger.error('Axes initialization error:', error);
        } finally {
            isInitializingAxes = false;
        }
    }

    // Function to close the splash screen
    function closeSplashScreen() {        
        // Single point of position tracking initialization
        if (robotStore.getCurrentModel()) {
            robotStore.startPositionTracking();
            logger.info('Position tracking started');
        }
        // Set 3D simulation running flag
        // 3D sim running is now managed by robotStore directly
        // Call the close callback
        onclose?.();
    }

    // Function to toggle simulation mode
    function toggleSimulationMode(active: boolean) {
        // Clear any current error when changing modes
        currentError = null;
        systemStore.update(state => ({ ...state, isSimulationMode: active }));
        console.log("toggleSimulationMode called with:", active);
    }
</script>

{#if visible}
<div class="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
    <!-- Debug information -->
    <div class="fixed top-4 right-4 bg-black/80 text-white p-2 rounded text-xs z-50 max-w-xs">
        connected: {connected}<br>
        simulationMode: {simulationMode}<br>
        isLoadingConfig: {isLoadingConfig}<br>
        canConnect: {canConnect}<br>
        canLoadConfig: {canLoadConfig}<br>
        configLoaded: {configLoaded}<br>
        Button disabled: {!canLoadConfig}<br>
        serverSystemStatus: {get(systemStore).isNetworkInitialized && get(systemStore).isAxesInitialized ? 'ready' : get(systemStore).serverSystemError ? 'error' : 'idle'}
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
                            checked={simulationMode}
                            onCheckedChange={toggleSimulationMode}
                            disabled={isConnecting}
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
                                disabled={isConnecting || simulationMode}
                            />
                        </div>
                        
                        <div class="space-y-2">
                            <Label for="server-port">Port</Label>
                            <Input 
                                id="server-port" 
                                bind:value={serverPort} 
                                placeholder="5000" 
                                disabled={isConnecting || simulationMode}
                            />
                        </div>
                    </div>
                    
                    <Button
                        class="w-full"
                        disabled={!canConnect}
                        onclick={connectToServer}
                    >
                        {#if isConnecting}
                            <div class="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mr-2"></div>
                            {connectButtonText}
                        {:else if connected}
                            <CheckCircle class="h-4 w-4 mr-2" />
                            {connectButtonText}
                        {:else}
                            {connectButtonText}
                        {/if}
                    </Button>
                    
                    {#if !connected && currentError && !isConnecting}
                        <div class="flex items-center text-destructive text-sm">
                            <AlertCircle class="h-4 w-4 mr-2" />
                            {currentError}
                        </div>
                    {/if}
                </div>
                
                <!-- Configuration Section -->
                <div class="space-y-4">
                    <h3 class="text-lg font-medium">Configuration</h3>
                    
                    <div>
                        <Button
                            variant="outline"
                            class="w-full justify-between"
                            disabled={!canLoadConfig}
                            onclick={() => {
                                console.log("Button clicked! canLoadConfig:", canLoadConfig, "simulationMode:", simulationMode, "connected:", connected, "isLoadingConfig:", isLoadingConfig);
                                readConfiguration();
                            }}
                        >
                            <span>{simulationMode ? 'Load Default Configuration' : 'Read Configuration'}</span>
                            
                            {#if isLoadingConfig}
                                <div class="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                            {:else if configLoaded}
                                <div class="flex items-center">
                                <CheckCircle class="h-4 w-4 text-success" />
                                    {#if get(controller).configVersion}
                                        <span class="ml-1 text-xs opacity-70">{get(controller).configVersion}</span>
                                    {/if}
                                </div>
                            {/if}
                        </Button>
                        
                        {#if configError && !isLoadingConfig}
                            <div class="flex items-start text-destructive text-sm mt-2 p-2 bg-destructive/10 rounded border border-destructive/20">
                                <AlertCircle class="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                                <div>
                                    <p class="font-medium">Configuration Error:</p>
                                    <p class="whitespace-pre-wrap break-words">{configError}</p>
                                </div>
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
                                disabled={!canInitNetwork}
                                onclick={initializeNetwork}
                            >
                                <span>Initialize Network</span>
                                
                                {#if isInitializingNetwork}
                                    <div class="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                                {:else if networkInitialized}
                                    <CheckCircle class="h-4 w-4 text-success" />
                                {/if}
                            </Button>
                            
                            {#if networkError}
                                <div class="flex items-center text-destructive text-sm mt-1">
                                    <AlertCircle class="h-4 w-4 mr-2" />
                                    {networkError}
                                </div>
                            {/if}
                        </div>
                        
                        <div>
                            <Button
                                variant="outline"
                                class="w-full justify-between"
                                disabled={!canInitAxes}
                                onclick={initializeAxes}
                            >
                                <span>Initialize Axes</span>
                                
                                {#if isInitializingAxes}
                                    <div class="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                                {:else if axesInitialized}
                                    <CheckCircle class="h-4 w-4 text-success" />
                                {/if}
                            </Button>
                            
                            {#if axesError}
                                <div class="flex items-center text-destructive text-sm mt-1">
                                    <AlertCircle class="h-4 w-4 mr-2" />
                                    {axesError}
                                </div>
                            {/if}
                        </div>
                        
                        {#if serverReady}
                            <div class="flex items-center text-success text-sm mt-1">
                                <CheckCircle class="h-4 w-4 mr-2" />
                                System initialization complete
                            </div>
                        {/if}
                    </div>
                </div>
            </div>
        </Card.Content>
        
        <Card.Footer>
            <Button 
                class="w-full" 
                variant={canClose ? "default" : "outline"}
                onclick={closeSplashScreen}
            >
            {#if simulationMode}
                Start Simulation
            {:else if canClose}
                Start Using Robot Controller
            {:else}
                Skip Setup
            {/if}
            </Button>
        </Card.Footer>
    </Card.Root>
</div>
{/if}
