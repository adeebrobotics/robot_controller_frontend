<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import { Badge } from "$lib/components/ui/badge";
    import { Viz3dRenderer } from "$lib/painters/viz3d_renderer";
    import { robotLoader } from "$lib/services/robot_loader";
    import type { RobotModelType } from "$lib/services/robot_loader";
    import { roboVizStore } from "$lib/stores/roboViz/index.svelte";
    import type { RobotPartOrientations } from "$lib/robo_models/interfaces/robot_model";
    import { isRunning, isSimulationMode, connection } from '$lib/stores/system/index.svelte';
    import { start, stop } from '$lib/stores/system/runtime.svelte';
    import { Button } from '$lib/components/ui/button';
    import { Play, Pause } from '@lucide/svelte';
    import Viz3dToolbar from "./viz3d-toolbar.svelte";
    import { controllerStore as controller } from "$lib/stores/controller/index.svelte";
    import { logger } from '$lib/utils/logger';

    const { showSplashScreen = false } = $props();

    let container: HTMLDivElement;
    let renderer = $state<Viz3dRenderer | null>(null);
    let loadError = $state<string | null>(null);
    let isInitialized = $state(false);

    // Function: Update robot visuals with current orientations
    function updateRobotVisuals(orientations: RobotPartOrientations) {
        if (!isInitialized || !renderer) return;
        
        const model = roboVizStore.currentModel();
        
        if (!orientations || !model) return;
        
        try {
            renderer.updateRobotVisuals(orientations);
            logger.debug('Robot visuals updated');
        } catch (error) {
            logger.error('Error updating robot visuals:', error);
        }
    }

    function handleSimulationStateChange() {
        if (!isInitialized || !renderer || showSplashScreen) return;

        if (isRunning.current) {
            roboVizStore.startPositionTracking();
            logger.info('Simulation started: rendering and position tracking enabled');
        } else {
            roboVizStore.stopPositionTracking();
            logger.info('Simulation stopped: position tracking disabled');
        }
    }

    // Handle toggle simulation
    function toggleSimulation() {
        console.log('toggleSimulation called');
        if (isRunning.current) {
            stop();
        } else {
            start();
        }
    }


    // Function: Handle simulation state changes
    // function setupAndRender () {
    //     if (!isInitialized || !renderer || showSplashScreen) return;
        
    //     renderer.stopRendering();
    //     console.log('----', 'isRunning.current', isRunning.current, isInitialized, renderer);

    //     // Update robot visuals with current orientations
    //     updateRobotVisuals(roboVizStore.partOrientations()!);
    //     console.log("---- updateRobotVisuals with current orientations:", roboVizStore.partOrientations());
        
    //     // Start/stop rendering and position tracking based on simulation state
    //     if (isRunning.current) {
    //         roboVizStore.startPositionTracking();
    //         logger.info(' ==== Simulation started: rendering and position tracking enabled');
    //     } else {
    //         console.log("--- isRunning is false");
    //     }

    //     renderer.startRendering();
    //     if (!isRunning.current) {
    //         logger.info('Simulation stopped: position tracking disabled');
    //     }
    // }
    

    // Effect: Only track orientations and model changes
    $effect(() => {
        const orientations = roboVizStore.partOrientations();
        const model = roboVizStore.currentModel();
        
        // Only call function when we have the reactive values we care about
        if (orientations && model) {
            updateRobotVisuals(orientations);
        }
    });

    // Effect: Only track simulation running state
    $effect(() => {
        const running = isRunning.current;
        // Call function for both start and stop cases
        handleSimulationStateChange();
    });

    /**
     * ✅ Simplified initialization using controller store
     */
    async function initializeSimulation() {
        if (!container) return;
        if (isInitialized) return;

        try {
            // Use default configuration values directly
            const backgroundColor = '#e5e5e5';
            renderer = new Viz3dRenderer(container, {
                backgroundColor,
                showGrid: false,
                gridSize: 2,
                gridDivisions: 20,
                cameraPosition: [0, 0, 2],
                cameraTarget: [0, 0, 0]
            });

            // ✅ Get model name from controller store
            let modelName = controller.getRobotModelName();
            if (!modelName) {
                logger.info('No robot model specified, using default model: ARC1000');
                modelName = "ARC1000";
            }
            
            logger.info(`Initializing 3D simulation with model: ${modelName}`);
            
            // Check if we have a valid model name
            if (!modelName) {
                logger.info('No robot model specified, skipping model initialization');
                // Don't set isInitialized = true, so the warning message can show
                return;
            }
            
            try {
                // Initialize the model via the store
                await roboVizStore.loadModel(modelName);
                
                if (!roboVizStore.currentModel()) {
                    throw new Error(`Failed to initialize model: ${modelName}`);
                }
                
                // ✅ One-time setup only (no model dependency in renderer)
                renderer.setupRobotVisuals(roboVizStore.currentModel()!);
                renderer.startRendering();
                logger.info('Sim3d initialized successfully');
                isInitialized = true;
                
            } catch (modelError) {
                // If model loading fails, set the error state
                const errorMessage = modelError instanceof Error ? modelError.message : String(modelError);
                logger.error(`Failed to load model ${modelName}:`, errorMessage);
                throw new Error(`Failed to load model: ${errorMessage}`);
            }
        } catch (error) {
            logger.error('Error initializing 3D simulation:', error);
            loadError = error instanceof Error ? error.message : 'Failed to initialize simulation';
        }
    }

    onMount(() => {
        // ✅ Initialize immediately when component mounts
        if (container) {
            initializeSimulation();
        }
    });

    // Track the last initialized model to prevent redundant initialization
    let lastInitializedModel = $state<string | null>(null);
    
    // Watch for changes in robot model name and re-initialize only when needed
    $effect(() => {
        const modelName = controller.getRobotModelName();
        
        // Only re-initialize if:
        // 1. Component is mounted (container exists)
        // 2. Model name has actually changed from what we last initialized
        // 3. We have a valid model name
        if (modelName && modelName !== lastInitializedModel) {
            logger.info(`Robot model changed from '${lastInitializedModel}' to '${modelName}', re-initializing visualization`);
            
            // Reset state for re-initialization
            isInitialized = false;
            loadError = null;
            lastInitializedModel = modelName;

            initializeSimulation();
        }
    });

    onDestroy(() => {
        // Clean up resources
        if (renderer) {
            renderer.dispose();
            renderer = null;
        }
        
        // Store handles all model cleanup
        roboVizStore.reset();
        
        // No need to update system store as it's handled differently now
        isInitialized = false;
    });
</script>

<div class="bg-muted/50 relative flex w-full h-full flex-col rounded-xl">
    <Badge variant="outline" class="absolute right-3 top-3">
        run: {isRunning.current}
        {#if loadError}
            <span class="text-destructive">Error: {loadError}</span>
        {:else if connection.lastHeartbeatTstamp()}
            {isSimulationMode() ? '3D Simulation' : '3D View'}
        {:else}
            Disconnected
        {/if}
    </Badge>
    
    <div class="flex-1 overflow-hidden">
        <!-- 3D Simulation container -->
        <div bind:this={container} class="w-full h-full align-left">
            <!-- The 3D scene will be rendered here by Three.js -->
            {#if !isInitialized && !loadError}
                <div class="absolute inset-0 flex items-center justify-center">
                    <div class="text-center p-4 rounded-lg">
                        {#if !connection.lastHeartbeatTstamp()}
                            <p class="text-lg font-semibold">Not connected to server</p>
                            <p class="text-muted-foreground">Please connect to the server to load the robot visualization.</p>
                        {:else if !controller.getRobotModelName()}
                            <div class="text-center space-y-4">
                                <div class="text-yellow-600 dark:text-yellow-400">
                                    <svg class="w-12 h-12 mx-auto mb-2" fill="currentColor" viewBox="0 0 20 20">
                                        <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path>
                                    </svg>
                                </div>
                                <div>
                                    <p class="text-lg font-semibold text-yellow-700 dark:text-yellow-300">Warning: No Robot Model Found</p>
                                    <p class="text-muted-foreground mt-1">No robot model is configured in the current setup.</p>
                                </div>
                                <button 
                                    class="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                                    onclick={async () => {
                                        try {
                                            const success = controller.setRobotModelName('ARC1000');
                                            if (success) {
                                                // Trigger re-initialization of the visualization
                                                isInitialized = false;
                                                loadError = null;
                                            } else {
                                                loadError = 'Failed to set robot model to ARC1000';
                                            }
                                        } catch (error) {
                                            const errorMessage = error instanceof Error ? error.message : String(error);
                                            loadError = `Error setting robot model: ${errorMessage}`;
                                        }
                                    }}
                                >
                                    Load Default Model (ARC1000)
                                </button>
                                <p class="text-xs text-muted-foreground">Or load a robot configuration to specify a different model.</p>
                            </div>
                        {/if}
                    </div>
                </div>
            {/if}
        </div>
        
        <!-- Toolbar -->
        {#if isInitialized && !loadError}
            <Viz3dToolbar />
        {/if}

        <!-- Play/Pause button positioned in bottom right corner -->
        {#if isInitialized && !loadError}
            <div class="absolute bottom-4 right-4 z-10">
                <Button 
                    variant={isRunning.current ? "default" : "outline"} 
                    size="icon" 
                    class="h-12 w-12 transition-all hover:brightness-110 hover:shadow-sm hover:scale-105"
                    onclick={toggleSimulation}  
                    title={isRunning.current ? "Pause Simulation" : "Start Simulation"}
                >
                    {#if isRunning.current}
                        <Pause class="h-6 w-6" />
                    {:else}
                        <Play class="h-6 w-6" />
                    {/if}
                </Button>
            </div>
        {/if}
    </div>

    {#if loadError}
        <div class="absolute inset-0 flex items-center justify-center bg-background/80">
            <div class="text-destructive text-center p-4 rounded-lg bg-background/95 shadow-lg">
                <p class="font-semibold">Failed to load simulation</p>
                <p class="text-sm mt-2">{loadError}</p>
                <button 
                    class="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                    onclick={() => {
                        loadError = null;
                        isInitialized = false;
                        initializeSimulation();
                    }}
                >
                    Retry
                </button>
            </div>
        </div>
    {/if}
</div>
