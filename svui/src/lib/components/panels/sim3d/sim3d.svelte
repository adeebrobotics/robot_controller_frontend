<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import { Badge } from "$lib/components/ui/badge";
    import { Sim3dRenderer } from "$lib/painters/sim3d_renderer";
    import { robotLoader } from "$lib/services/robot_loader";
    import {
        sim3dStore,
        getModelParam
    } from "$lib/stores/sim3d";
    import { serverStore, isConnected, isSimulation } from "$lib/stores/server";
    import type { RobotState, RobotModel } from "$lib/robo_models/interfaces/robot_model";
    import { Vector3 } from 'three';
    import Sim3dToolbar from "./sim3d-toolbar.svelte";
    import { controller } from "$lib/stores/controller";

    const { showSplashScreen = false } = $props();

    let container: HTMLDivElement;
    let renderer = $state<Sim3dRenderer | null>(null);
    let robotModel = $state<RobotModel | null>(null);
    let loadError = $state<string | null>(null);
    
    // Track the last state to detect actual changes using $state
    let lastState = $state<{ modelParams?: Record<string, any> }>({});
    let isInitialized = $state(false);

    // Reactive values based on server state
    let isRunning = $derived($serverStore.is3DSimRunning);
    let selectedGroupIndex = $derived($sim3dStore.selectedGroupIndex);

    $effect(() => {
        if (!showSplashScreen && isInitialized) {
            // Start rendering when splash screen is closed and sim is initialized
            if (renderer) {
                renderer.startRendering();
            }
        }
    });

    // Effect to update robot model when store state changes
    $effect(() => {
        if (!robotModel || !$sim3dStore.modelName) return;
        
        // Get current parameters from the store
        const currentParams = $sim3dStore.modelParams;
        
        // Create a generic RobotState directly using the store's modelParams
        const state: RobotState = {
            modelParams: currentParams,
            modelType: $sim3dStore.modelName
        };
        
        // Perform generic deep comparison of modelParams to detect changes
        const hasChanges = !lastState.modelParams || 
            JSON.stringify(currentParams) !== JSON.stringify(lastState.modelParams);
        
        // Only update if something has actually changed
        if (hasChanges) {
            lastState = {
                modelParams: structuredClone(currentParams)
            };

            // Update the robot model with the current state
            robotModel.updateKinematics(state);
            
            // Explicitly trigger a visual update
            if (renderer) {
                renderer.updateRobotVisuals();
            }
            
            // Update our last state tracker with a deep copy
            lastState = {
                modelParams: structuredClone(currentParams)
            };
        }
    });

    /**
     * Helper function to extract model name from configuration
     */
    function getModelNameFromConfig(): string {
        const config = $controller.configuration;
        
        if (!config) {
            console.log("No configuration available, using default model");
            return 'ARC1000'; // Default model
        }
        
        // First check direct model property (for backward compatibility)
        if (config.model && typeof config.model === 'string' && config.model.trim() !== '') {
            console.log(`Found model in root config: ${config.model}`);
            return config.model.trim();
        } 
        
        // Then check in groups parameter (new structure)
        if (config.groups && Array.isArray(config.groups) && config.groups.length > 0) {
            // Get model from the first group that has a model_name property
            for (let i = 0; i < config.groups.length; i++) {
                const group = config.groups[i];
                if (group && typeof group.model_name === 'string' && group.model_name.trim() !== '') {
                    console.log(`Found model_name in group[${i}]: ${group.model_name}`);
                    return group.model_name.trim();
                }
            }
        }
        
        // Fallback to default if not found
        console.log("No model found in configuration, using default");
        return 'ARC1000';
    }

    /**
     * Initializes the 3D simulation environment
     * - Creates the renderer
     * - Loads the robot model
     * - Initializes the store
     * - Starts the rendering loop
     */
    async function initializeSimulation() {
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

            // Get the model name from configuration - no need for validation at this point
            const modelName = getModelNameFromConfig();
            
            console.log(`Initializing 3D simulation with model: ${modelName}`);
            
            try {
                // Initialize the model via the store - this handles loading the model, setting store state, and updating serverStore
                robotModel = await sim3dStore.initializeModel(modelName);
                
                if (!robotModel) {
                    throw new Error(`Failed to initialize model: ${modelName}`);
                }
                
                // Add the robot to the scene
                renderer.setRobotModel(robotModel);
                
                isInitialized = true;
                console.log('Sim3d initialized...');
                
                // Start rendering if splash screen is closed
                if (!showSplashScreen) {
                    renderer.startRendering();
                }
            } catch (modelError) {
                // If model loading fails, try with the default model
                console.error(`Failed to load model ${modelName}, falling back to default:`, modelError);
                
                try {
                    const defaultModel = 'ARC1000';
                    
                    // Initialize with default model via the store
                    robotModel = await sim3dStore.initializeModel(defaultModel);
                    
                    if (!robotModel) {
                        throw new Error(`Failed to initialize default model: ${defaultModel}`);
                    }
                    
                    // Add the robot to the scene
                    renderer.setRobotModel(robotModel);
                    
                    isInitialized = true;
                    
                    // Start rendering if splash screen is closed
                    if (!showSplashScreen) {
                        renderer.startRendering();
                    }
                } catch (fallbackError) {
                    const errorMessage = fallbackError instanceof Error ? fallbackError.message : String(fallbackError);
                    throw new Error(`Failed to load both specified model and default model: ${errorMessage}`);
                }
            }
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
        
        // Clean up robot model if loaded
        if ($sim3dStore.modelName) {
            robotLoader.disposeModel($sim3dStore.modelName);
            robotModel = null;
        }
        
        // Ensure updates are stopped
        serverStore.set3DSimRunning(false);
    });
</script>

<div class="bg-muted/50 relative flex w-full h-full flex-col rounded-xl">
    <Badge variant="outline" class="absolute right-3 top-3">
        {#if loadError}
            <span class="text-destructive">Error: {loadError}</span>
        {:else if $isConnected}
            {$isSimulation ? '3D Simulation' : '3D View'}
        {:else}
            Disconnected
        {/if}
    </Badge>
    
    <div class="flex-1 overflow-hidden">
        <!-- 3D Simulation container -->
        <div bind:this={container} class="w-full h-full">
            <!-- The 3D scene will be rendered here by Three.js -->
        </div>
        
        <!-- Toolbar -->
        {#if isInitialized && !loadError}
            <Sim3dToolbar selectedGroupIndex={selectedGroupIndex} />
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
                        initializeSimulation();
                    }}
                >
                    Retry
                </button>
            </div>
        </div>
    {/if}
</div>
