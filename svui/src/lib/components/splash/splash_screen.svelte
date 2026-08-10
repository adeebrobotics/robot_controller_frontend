<script lang="ts">
    import { logger } from '$lib/utils/logger';
    import { connection } from '$lib/stores/system/index.svelte';
    import { start } from '$lib/stores/system/runtime.svelte';
    import { DEBUG } from '$lib/config/debug';
    
    import { systemService as system } from '$lib/services/system.service';
    import { controllerStore as controller } from '$lib/stores/controller/index.svelte';
    import { roboVizStore as roboViz } from '$lib/stores/roboViz/index.svelte';
    import { apiStore } from '$lib/stores/system/api.svelte';
    
    import AdeebLogo from '$lib/assets/Adeeb.png';
    import { AlertCircle, CheckCircle, XCircle, AlertTriangle } from '@lucide/svelte';
    import * as Card from '$lib/components/ui/card';
    import { Button } from '$lib/components/ui/button';
    import { Input } from '$lib/components/ui/input';
    import { Label } from '$lib/components/ui/label';

    // Props
    let { visible = true, onclose } = $props();
    
    // State for the splash screen using Svelte 5 runes
    let serverAddress = $state('127.0.0.1');
    let serverPort = $state('55000');
    
    // Operation states
    let isConnecting = $state(false);
    let isLoadingConfig = $state(false);
    let isInitializingNetwork = $state(false);
    let isInitializingAxes = $state(false);
    let isInitializingAll = $state(false);
    let currentError = $state<string | null>(null);
    let networkError = $state<string | null>(null);
    let axesError = $state<string | null>(null);
    
    // Local state for configuration
    let configLoaded = $state(false);
    let configError = $state<string | null>(null);
    
    // Progress tracking for init all
    let currentInitStep = $state<string>('');
    
    import { onMount } from 'svelte';

    onMount(async () => {
        // Initialize error state from connection store
        currentError = connection.connectionError();
        
        // Load saved server configuration from cookie if available
        try {
            const response = await fetch('/api/config/server');
            if (response.ok) {
                const result = await response.json();
                if (result.success && result.data) {
                    serverAddress = result.data.address || '127.0.0.1';
                    serverPort = result.data.port || '55000';
                    logger.info('Loaded saved server configuration:', result.data);
                }
            }
        } catch (error) {
            logger.warn('Failed to load saved server configuration, using defaults:', error);
        }
        
        // In non-dev mode, automatically connect to server on mount
        if (!DEBUG && !connection.isConnected()) {
            await connectToServer();
        }
    });

    // Derived UI states using Svelte 5 runes
    const canConnect = $derived(!connection.isConnected() && !isConnecting && apiStore.isServerAvailable);
    const canLoadConfig = $derived(connection.isConnected() && !isLoadingConfig && apiStore.isServerAvailable);
    
    // System initialization states
    let networkInitialized = $state(false);
    let axesInitialized = $state(false);
    let serverReady = $derived(networkInitialized && axesInitialized);
    
    const canInitNetwork = $derived(connection.isConnected() && configLoaded && !networkInitialized && !isInitializingNetwork && apiStore.isServerAvailable);
    const canInitAxes = $derived(connection.isConnected() && networkInitialized && !axesInitialized && !isInitializingAxes && apiStore.isServerAvailable);
    const canClose = $derived(serverReady);
    const canInitAll = $derived(!isInitializingAll && !serverReady && !isConnecting && !isLoadingConfig && !isInitializingNetwork && !isInitializingAxes && apiStore.isServerAvailable);
    
    const connectButtonText = $derived(isConnecting 
        ? 'Connecting...' 
        : connection.isConnected() 
            ? `Connected (Server v${connection.softwareVersion()})` 
            : 'Connect');

    // Function to reset server state
    function resetServerState() {
        apiStore.resetServerState();
        currentError = null;
        networkError = null;
        axesError = null;
        configError = null;
        logger.info('Server state reset - page refresh recommended');
    }

    // Function to connect to server
    async function connectToServer() {
        connection.resetError();
        currentError = null;
        isConnecting = true;
        
        try {
            // Initialize server configuration and proxy
            logger.debug('Configuring server connection:', { address: serverAddress, port: serverPort });
            await connection.initConnection(serverAddress, serverPort);
            
            logger.debug('Checking server connection through proxy...');
            await connection.checkConnection();
            
            if (!connection.isConnected()) {
                throw new Error(connection.connectionError() || 'Failed to connect to server');
            }
            
            // Connection successful
            logger.info('Connected to server successfully');
        } catch (error: any) {
            currentError = error.message || 'Failed to connect to server';
            logger.error('Connection error:', error);
        } finally {
            isConnecting = false;
        }
    }

    // Function to read configuration
    async function readConfiguration() {
        currentError = null;
        configError = null;
        isLoadingConfig = true;
        
        try {
            // Fetch configuration from the server
            logger.info('Fetching configuration from server');
            await controller.loadFromServer();
            
            // Set configLoaded based on controller state
            configLoaded = controller.configuration() !== null;
            logger.info('Configuration loaded successfully');
        } catch (error: any) {
            currentError = error.message || 'Failed to read configuration';
            configError = controller.configurationError() || error.message || 'Failed to read configuration';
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
            let response = await system.initNetwork();
            
            if (!response.success) {
                throw new Error(response.error || 'Failed to initialize network');
            }

            // request ethercat operational mode
            response = await system.requestOperational();
            if (!response.success) {
                throw new Error(response.error || 'Failed to request pre-operational mode');
            }
            logger.info('Ecat operational mode requested successfully');
            
            networkInitialized = true;
            logger.info('Network initialized successfully');
        } catch (error: any) {
            const errorMsg = error.message || 'Failed to initialize network';
            networkError = errorMsg;
            currentError = errorMsg;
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
            // initialize axes
            let response = await system.initAxes();

            if (!response.success) {
                // axes init under most circumstances will only fail if axes were added to the config by the robot server and a reset is required,
                // this is for convenience for inexperienced users who connect a slave(s) but don't configure a axes for them in the config
                // this retry is only done once, the axis reset requirement is not meant to need more than one reset!
                // it is almost not possible to check the error code of initAxes in the case of a failure, so we conduct this onetime reset + retry
                // for any initAxes failure, finnally, we do not use the local api's for check connection, load from server, init network..., why?
                // because those will alter the disable visibility of the push buttons and that can be confusing for the user, we want to perform 
                // the retry silently "under the hood"
                await system.resetController();
                await connection.checkConnection(); // this will ensure the controller reset has completed
                await controller.loadFromServer();  // reload the config
                await system.initNetwork();
                await system.requestOperational();
                response = await system.initAxes();
            }

            if (!response.success) {
                throw new Error(response.error || 'Failed to initialize axes');
            }
            
            axesInitialized = true;
            logger.info('Axes initialized successfully');
        } catch (error: any) {
            const errorMsg = error.message || 'Failed to initialize axes';
            axesError = errorMsg;
            currentError = errorMsg;
            logger.error('Axes initialization error:', error);
        } finally {
            isInitializingAxes = false;
        }
    }

    // Function to initialize all settings sequentially
    async function initializeAllSettings() {
        isInitializingAll = true;
        currentError = null;
        configError = null;
        networkError = null;
        axesError = null;
        currentInitStep = '';
        
        try {
            logger.info('Starting complete system initialization...');
            
            // Step 1: Connect to server
            if (!connection.isConnected()) {
                currentInitStep = 'Connecting to server...';
                logger.info('Step 1: Connecting to server...');
                await connectToServer();
                if (!connection.isConnected()) {
                    throw new Error('Failed to connect to server');
                }
            }
            
            // Step 2: Load configuration
            if (!configLoaded) {
                currentInitStep = 'Loading configuration...';
                logger.info('Step 2: Loading configuration...');
                await readConfiguration();
                if (!configLoaded) {
                    throw new Error('Failed to load configuration');
                }
            }
            
            // Step 3: Initialize network
            if (!networkInitialized) {
                currentInitStep = 'Initializing network...';
                logger.info('Step 3: Initializing network...');
                await initializeNetwork();
                if (!networkInitialized) {
                    throw new Error('Failed to initialize network');
                }
            }
            
            // Step 4: Initialize axes
            if (!axesInitialized) {
                currentInitStep = 'Initializing axes...';
                logger.info('Step 4: Initializing axes...');
                await initializeAxes();
                if (!axesInitialized) {
                    throw new Error('Failed to initialize axes');
                }
            }
            
            currentInitStep = 'Initialization complete!';
            logger.info('All initialization steps completed successfully');
            
            // Auto-close the splash screen after successful initialization
            setTimeout(() => {
                closeSplashScreen();
            }, 500); // Small delay to show completion state
            
        } catch (error: any) {
            const errorMsg = error.message || 'Failed to initialize all settings';
            currentError = errorMsg;
            currentInitStep = '';
            logger.error('Initialization error:', error);
        } finally {
            isInitializingAll = false;
        }
    }

    // Function to close the splash screen
    function closeSplashScreen() {        
        // ✅ Auto-start runtime to trigger position tracking through proper channel
        // This will cause the viz3d component's effect to start position tracking
        if (controller.configuration()) {
            const modelName = controller.getRobotModelName();
            if (modelName) {
                start(); // Start runtime, which triggers viz3d effect
                logger.info('Runtime started for model:', modelName);
            }
        }
        
        // Call the close callback
        onclose?.();
        logger.info('Splash screen closed');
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
                {#if DEBUG}
                    <!-- Server Connection Section (Dev Mode Only) -->
                    <div class="space-y-4">
                        <h3 class="text-lg font-medium">Server Connection</h3>
                        
                        <div class="grid grid-cols-2 gap-4">
                            <div class="space-y-2">
                                <Label for="server-address">Server Address</Label>
                                <Input 
                                    id="server-address" 
                                    bind:value={serverAddress} 
                                    placeholder="127.0.0.1" 
                                    disabled={isConnecting}
                                />
                            </div>
                            
                            <div class="space-y-2">
                                <Label for="server-port">Port</Label>
                                <Input 
                                    id="server-port" 
                                    bind:value={serverPort} 
                                    placeholder="55000" 
                                    disabled={isConnecting}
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
                            {:else if connection.isConnected()}
                                <CheckCircle class="h-4 w-4 mr-2" />
                                {connectButtonText}
                            {:else}
                                {connectButtonText}
                            {/if}
                        </Button>
                        
                        {#if !connection.isConnected() && currentError && !isConnecting}
                            <div class="flex items-center text-destructive text-sm">
                                <AlertCircle class="h-4 w-4 mr-2" />
                                {currentError}
                            </div>
                        {/if}
                    </div>
                {/if}
                
                <!-- Master Timeout Error Section -->
                {#if apiStore.isServerDisabled && apiStore.serverErrorMessage}
                    <div class="space-y-4 p-4 border border-destructive rounded-lg bg-destructive/5">
                        <div class="flex items-center text-destructive">
                            <XCircle class="h-5 w-5 mr-2" />
                            <h3 class="text-lg font-medium">Server Timeout</h3>
                        </div>
                        
                        <div class="text-destructive text-sm">
                            {apiStore.serverErrorMessage}
                        </div>
                        
                        <Button
                            variant="destructive"
                            class="w-full"
                            onclick={resetServerState}
                        >
                            Reset Server State
                        </Button>
                        
                        <div class="text-muted-foreground text-xs text-center">
                            After resetting, please refresh the page to continue.
                        </div>
                    </div>
                {/if}
                
                <!-- Configuration Section -->
                <div class="space-y-4">
                    <h3 class="text-lg font-medium">Configuration</h3>
                    
                    <div>
                        <Button
                            variant="outline"
                            class="w-full justify-between"
                            disabled={!canLoadConfig}
                            onclick={() => { readConfiguration(); }}
                        >
                            <span>Read Configuration</span>
                            
                            {#if isLoadingConfig}
                                <div class="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                            {:else if configLoaded}
                                <div class="flex items-center">
                                <CheckCircle class="h-4 w-4 text-success" />
                                    {#if controller.configVersion()}
                                        <span class="ml-1 text-xs opacity-70">{controller.configVersion()}</span>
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
                
                <!-- Init All Progress Indicator -->
                {#if isInitializingAll && currentInitStep}
                    <div class="space-y-4 p-4 border border-primary/20 rounded-lg bg-primary/5">
                        <div class="flex items-center text-primary">
                            <div class="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin mr-2"></div>
                            <h3 class="text-lg font-medium">Initializing System</h3>
                        </div>
                        
                        <div class="text-primary text-sm">
                            {currentInitStep}
                        </div>
                        
                        <div class="w-full bg-primary/10 rounded-full h-2">
                            <div class="bg-primary h-2 rounded-full animate-pulse" style="width: 100%"></div>
                        </div>
                    </div>
                {/if}
            </div>
        </Card.Content>
        
        <Card.Footer>
            <div class="w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Button 
                    class="w-full" 
                    variant="secondary"
                    disabled={!canInitAll}
                    onclick={initializeAllSettings}
                >
                {#if isInitializingAll}
                    <div class="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mr-2"></div>
                    {currentInitStep || 'Initializing...'}
                {:else}
                    Initialize All
                {/if}
                </Button>
                <Button 
                    class="w-full" 
                    variant={canClose ? "default" : "outline"}
                    disabled={isInitializingAll}
                    onclick={closeSplashScreen}
                >
                {#if canClose}
                    Start Using Robot Controller
                {:else}
                    Skip Setup
                {/if}
                </Button>
            </div>
        </Card.Footer>
    </Card.Root>
</div>
{/if}
