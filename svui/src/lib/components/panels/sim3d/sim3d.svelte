<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import { Badge } from "$lib/components/ui/badge";
    import { Sim3dRenderer } from "$lib/painters/sim3d_renderer";
    import { robotLoader } from "$lib/services/robot_loader";
    import {
        sim3dStore,
        isRobotControllerConnected,
        getModelParam
    } from "$lib/stores/sim3d";
    import { simulationStore } from "$lib/stores/simulation";
    import { serverStore } from "$lib/stores/server";
    import type { RobotState, RobotModel } from "$lib/robo_models/interfaces/robot_model";
    import { Vector3 } from 'three';

    const { showSplashScreen = false } = $props();

    let container: HTMLDivElement;
    let renderer = $state<Sim3dRenderer | null>(null);
    let robotModel = $state<RobotModel | null>(null);
    let loadError = $state<string | null>(null);
    
    // Track the last state to detect actual changes using $state
    let lastState = $state<{ modelParams?: Record<string, any> }>({});
    let isInitialized = $state(false);

    $effect(() => {
        if (!showSplashScreen) {
            startUpdates();
        }
    });


    // Effect to update robot model when store state changes
    $effect(() => {
        if (!robotModel || !$sim3dStore.modelType) return;
        
        // Get current parameters from the store
        const currentParams = $sim3dStore.modelParams;
        
        // Create a generic RobotState directly using the store's modelParams
        const state: RobotState = {
            modelParams: currentParams,
            modelType: $sim3dStore.modelType
        };
        
        // Perform generic deep comparison of modelParams to detect changes
        const hasChanges = !lastState.modelParams || 
            JSON.stringify(currentParams) !== JSON.stringify(lastState.modelParams);


        
        // Only update if something has actually changed
        // DEBUG LOG: Check if changes were detected by effect
        console.log('Sim3D Effect: hasChanges comparison result =', hasChanges);
        if (hasChanges) {
            // Log for debugging
            console.log("the changes are", JSON.stringify(currentParams, null, 2));
            console.log("the last state is", JSON.stringify(lastState.modelParams, null, 2));

            lastState = {
                modelParams: structuredClone(currentParams)
            };

            console.log('State changed, updating robot visuals', currentParams);
            
            // Update the robot model with the current state
            // DEBUG LOG: Check state before updating kinematics
            console.log('Sim3D: State before updateKinematics:', JSON.stringify(state, null, 2));
            robotModel.updateKinematics(state);
            
            // Explicitly trigger a visual update
            if (renderer) {
                renderer.updateRobotVisuals();
                console.log('Sim3D: Called renderer.updateRobotVisuals()');
            }
            
            // Update our last state tracker with a deep copy
            lastState = {
                modelParams: structuredClone(currentParams)
            };
        }
    });

    function startUpdates() {
        // Do not start rendering until the splash screen is hidden
        if (showSplashScreen) return;
        console.log('Sim3D: Calling sim3dStore.startAutoUpdates()');

        if (!$simulationStore && $serverStore.connectionInitiated) {
            // Connect to the robot controller (simulation mode by default)
            console.log('Sim3D: Calling sim3dStore.connect()');
            sim3dStore.connect();
        }
        if (isInitialized) {
            // Start rendering
            if (renderer) {
                renderer.startRendering();
            }
            // Start auto updates
            sim3dStore.startAutoUpdates();
        }
    }

    /**
     * Initializes the 3D simulation environment
     * - Creates the renderer
     * - Loads the robot model
     * - Initializes the store
     * - Starts the rendering loop
     */
    async function initializeSimulation() {
        console.log("-------- initializing simulation", isInitialized);
        if (!container) return;
        if (isInitialized) return;

        try {
            // Initialize the renderer with custom configuration
            // Use getModelParam helper to get configuration values with defaults
            const backgroundColor = getModelParam('backgroundColor', '#e5e5e5');
            
            renderer = new Sim3dRenderer(container, {
                backgroundColor,
                showGrid: true,
                gridSize: 2,
                gridDivisions: 20,
                cameraPosition: [0, 0, 2],
                cameraTarget: [0, 0, 0]
            });

            // Load the robot model from configuration instead of hardcoding
            // For now we're setting a default, but this should be loaded from config
            const modelType = getModelParam('modelType', 'ARC1000');
            robotModel = await robotLoader.loadModel(modelType);
            
            // Initialize the store with the model type
            await sim3dStore.initializeModel(modelType);
            
            // Set the robot model in the store
            sim3dStore.setRobotModel(robotModel);
            
            // Add the robot to the scene
            renderer.setRobotModel(robotModel);

            isInitialized = true;
            startUpdates();

        } catch (error) {
            console.error('Error initializing 3D simulation:', error);
            loadError = error instanceof Error ? error.message : 'Failed to initialize simulation';
        }
    }

    onMount(() => {
        initializeSimulation();
    });

    onDestroy(() => {
        // Clean up resources
        if (renderer) {
            renderer.dispose();
            renderer = null;
        }
        if (robotModel && $sim3dStore.modelType) {
            robotLoader.disposeModel($sim3dStore.modelType);
            robotModel = null;
        }
        sim3dStore.disconnect();
    });
</script>

<div class="bg-muted/50 relative flex w-full h-full flex-col rounded-xl">
    <Badge variant="outline" class="absolute right-3 top-3">
        {#if loadError}
            <span class="text-destructive">Error: {loadError}</span>
        {:else if $isRobotControllerConnected}
            {$simulationStore ? '3D Simulation' : '3D View'}
        {:else}
            Disconnected
        {/if}
    </Badge>
    
    <div class="flex-1 overflow-hidden">
        <!-- 3D Simulation container -->
        <div bind:this={container} class="w-full h-full">
            <!-- The 3D scene will be rendered here by Three.js -->
        </div>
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
                        initializeSimulation();
                    }}
                >
                    Retry
                </button>
            </div>
        </div>
    {/if}
</div>
