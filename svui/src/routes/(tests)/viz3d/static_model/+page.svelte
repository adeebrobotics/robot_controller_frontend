<script lang="ts">
    import { onMount } from "svelte";
    import { Badge } from "$lib/components/ui/badge";
    import { DEBUG } from '$lib/config/debug';
    import { Viz3dRenderer } from "$lib/painters/viz3d_renderer";
    import { roboVizStore } from "$lib/stores/roboViz/index.svelte";
    import { controllerStore as controller } from "$lib/stores/controller/index.svelte";

    let container: HTMLDivElement;
    let renderer = $state<Viz3dRenderer | null>(null);
    let loadError = $state<string | null>(null);
    let isInitialized = $state(false);
    let isLoading = $state(false);

    // Effect: Update robot visuals when part orientations change
    $effect(() => {
        const orientations = roboVizStore.getLatestOrientations();
        const model = roboVizStore.currentModel();
        
        if (!isInitialized || !renderer || !orientations || !model) return;
        
        try {
            renderer.updateRobotVisuals(orientations);
            if (DEBUG) console.log('Robot visuals updated in test page');
        } catch (error) {
            console.error('Error updating robot visuals:', error);
        }
    });

    async function initializeTestSimulation() {
        if (!container) return;
        if (isInitialized) return;

        isLoading = true;
        loadError = null;

        try {
            if (DEBUG) console.log('Initializing test simulation with static Adeeb-D1000Z model');

            // Load default configuration first
            await controller.loadDefaultConfig();
            if (DEBUG) console.log('Default configuration loaded for test');
            
            // Verify configuration was loaded
            const config = controller.configuration();
            if (DEBUG) console.log('Configuration state:', config);

            // Set the robot model to Adeeb-D1000Z explicitly
            const modelSet = controller.setRobotModelName('Adeeb-D1000Z');
            if (DEBUG) console.log('Model set result:', modelSet);
            
            if (!modelSet) {
                throw new Error('Failed to set robot model to Adeeb-D1000Z');
            }
            
            // Verify model name was set
            const modelName = controller.getRobotModelName();
            console.log('#####################Current model name:', modelName);
            if (DEBUG) console.log('Current model name:', modelName);

            // Initialize the 3D renderer with test-specific settings
            renderer = new Viz3dRenderer(container, {
                backgroundColor: '#e5e5e5',
                showGrid: true,
                gridSize: 2,
                gridDivisions: 20,
                cameraPosition: [0, 0, 2],
                cameraTarget: [0, 0, 0]
            });
            
            if (DEBUG) console.log('3D renderer initialized');

            // Load the model using controller group or Delta type
            if (DEBUG) console.log('Starting model load');
            try {
                const targetGroup = controller.configuration()?.groups?.[0] ?? 'Delta';
                await roboVizStore.loadModel(targetGroup);
                if (DEBUG) console.log('Model load completed');
            } catch (modelError) {
                console.error('Model loading failed:', modelError);
                throw new Error(`Model loading failed: ${modelError instanceof Error ? modelError.message : String(modelError)}`);
            }
            
            const currentModel = roboVizStore.currentModel();
            if (DEBUG) console.log('Current model after load:', currentModel);
            
            if (!currentModel) {
                throw new Error('Failed to load Adeeb-D1000Z model - currentModel is null');
            }
            
            
            // Setup robot visuals - this adds the model to the scene
            if (DEBUG) console.log('Setting up robot visuals in renderer');
            try {
                // Check if model has parts
                renderer.setupRobotVisuals(currentModel);
                if (DEBUG) console.log('Robot visuals setup completed - model added to scene');
            } catch (setupError) {
                console.error('Failed to setup robot visuals:', setupError);
                throw new Error(`Robot visuals setup failed: ${setupError instanceof Error ? setupError.message : String(setupError)}`);
            }
            
            // Start rendering immediately for static display
            if (DEBUG) console.log('Renderer started');
            renderer.startRendering();
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            // Update robot visuals with current orientations
            // if (partOrientations) {
            //     try {
            //         renderer.updateRobotVisuals(partOrientations);
            //         if (DEBUG) console.log('Robot visuals updated with orientations');
            //     } catch (visualError) {
            //         console.error('Failed to update robot visuals:', visualError);
            //         // Don't throw here, just log the error
            //     }
            // }
            
            isInitialized = true;
            if (DEBUG) console.log('Test simulation initialized successfully');

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            console.error('Error initializing test simulation:', errorMessage);
            loadError = errorMessage;
        } finally {
            isLoading = false;
        }
    }

    onMount(() => {
        if (container) {
            initializeTestSimulation();
        }
    });

    function retryInitialization() {
        loadError = null;
        isInitialized = false;
        initializeTestSimulation();
    }
</script>

<div class="min-h-screen bg-background p-6">
    <div class="max-w-7xl mx-auto">
        <!-- Header -->
        <div class="mb-6">
            <h1 class="text-3xl font-bold text-foreground mb-2">Viz3D Static Model Test</h1>
            <p class="text-muted-foreground">
                Test page for the 3D visualization canvas with static Adeeb-D1000Z robot model
            </p>
        </div>

        <!-- Status Badge -->
        <div class="mb-4">
            <Badge variant={loadError ? "destructive" : isInitialized ? "default" : "secondary"}>
                {#if loadError}
                    Error: Failed to load
                {:else if isLoading}
                    Loading...
                {:else if isInitialized}
                    ✅ Adeeb-D1000Z Model Loaded
                {:else}
                    Initializing...
                {/if}
            </Badge>
        </div>

        <!-- 3D Canvas Container -->
        <div class="bg-card border rounded-lg shadow-sm overflow-hidden">
            <div class="p-4 border-b bg-muted/50">
                <h2 class="text-lg font-semibold">3D Visualization Canvas</h2>
                <p class="text-sm text-muted-foreground">Static Adeeb-D1000Z robot model with grid</p>
            </div>
            
            <div class="relative" style="height: 600px;">
                <!-- 3D Simulation container -->
                <div bind:this={container} class="w-full h-full">
                    <!-- The 3D scene will be rendered here by Three.js -->
                    
                    {#if isLoading}
                        <div class="absolute inset-0 flex items-center justify-center bg-background/80">
                            <div class="text-center p-4">
                                <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                                <p class="text-lg font-semibold">Loading Adeeb-D1000Z Model...</p>
                                <p class="text-muted-foreground">Initializing 3D visualization</p>
                            </div>
                        </div>
                    {/if}

                    {#if loadError}
                        <div class="absolute inset-0 flex items-center justify-center bg-background/80">
                            <div class="text-destructive text-center p-4 rounded-lg bg-background/95 shadow-lg max-w-md">
                                <div class="text-red-500 mb-4">
                                    <svg class="w-12 h-12 mx-auto" fill="currentColor" viewBox="0 0 20 20">
                                        <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path>
                                    </svg>
                                </div>
                                <p class="font-semibold mb-2">Failed to load test simulation</p>
                                <p class="text-sm mb-4">{loadError}</p>
                                <button 
                                    class="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                                    onclick={retryInitialization}
                                >
                                    Retry
                                </button>
                            </div>
                        </div>
                    {/if}

                    {#if !isInitialized && !isLoading && !loadError}
                        <div class="absolute inset-0 flex items-center justify-center">
                            <div class="text-center p-4">
                                <p class="text-lg font-semibold text-muted-foreground">Initializing...</p>
                            </div>
                        </div>
                    {/if}
                </div>
            </div>
        </div>

        <!-- Test Information -->
        <div class="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="bg-card border rounded-lg p-4">
                <h3 class="font-semibold mb-2">Test Configuration</h3>
                <ul class="text-sm text-muted-foreground space-y-1">
                    <li>• Model: Adeeb-D1000Z (Default)</li>
                    <li>• Configuration: Default Config</li>
                    <li>• Grid: Enabled (2x2 units, 20 divisions)</li>
                    <li>• Camera: Positioned at [1.5, 1.5, 1.5]</li>
                    <li>• Background: Light gray (#f0f0f0)</li>
                </ul>
            </div>
            
            <div class="bg-card border rounded-lg p-4">
                <h3 class="font-semibold mb-2">Expected Features</h3>
                <ul class="text-sm text-muted-foreground space-y-1">
                    <li>• 3D robot model visualization</li>
                    <li>• Interactive camera controls (orbit, zoom, pan)</li>
                    <li>• Grid reference system</li>
                    <li>• Static model display (no animation)</li>
                    <li>• Proper lighting and materials</li>
                </ul>
            </div>
        </div>

        <!-- Navigation -->
        <div class="mt-6 flex justify-between items-center">
            <a 
                href="/tests" 
                class="text-primary hover:text-primary/80 transition-colors"
            >
                ← Back to Tests
            </a>
            
            <div class="text-sm text-muted-foreground">
                Test Page: /tests/viz3d/static_model
            </div>
        </div>
    </div>
</div>
