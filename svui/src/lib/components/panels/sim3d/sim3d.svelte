<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import { Badge } from "$lib/components/ui/badge";
    import { Sim3dRenderer } from "$lib/painters/sim3d_renderer";
    import { robotLoader } from "$lib/services/robot_loader";
    import type { RobotModelType } from "$lib/services/robot_loader";
    import {
        robotStore
    } from "$lib/stores/sim3d";
    import { serverStore, isConnected, isSimulation } from "$lib/stores/server";
    import type { RobotState, RobotModel } from "$lib/robo_models/interfaces/robot_model";
    import type { RobotPosition } from "$lib/robo_models/interfaces/robot_position";
    import { Vector3 } from 'three';
    import Sim3dToolbar from "./sim3d-toolbar.svelte";
    import { controller } from "$lib/stores/controller";
    import { logger } from '$lib/logger';

    const { showSplashScreen = false } = $props();

    let container: HTMLDivElement;
    let renderer = $state<Sim3dRenderer | null>(null);
    let robotModel = $state<RobotModel | null>(null);
    let loadError = $state<string | null>(null);
    let isInitialized = $state(false);

    // Derived flags for targeted reactivity
    let visualUpdateFlag = $derived(robotStore.hasVisualUpdates());
    let isRunning = $derived($serverStore.is3DSimRunning);
    let selectedGroupIndex = $derived(robotStore.getSelectedGroupIndex());

    // Effect 1: Handle visual updates (only when flag changes)
    $effect(() => {
        if (!isInitialized || !isRunning || !visualUpdateFlag) return;
        
        const position = robotStore.getCurrentPosition();
        
        // If initialized, model and renderer are guaranteed to exist
        // Only need to check if we have position data, but renderer is checked to get rid of the warning
        if (position && renderer) {
            try {
                // Request renderer to update visuals with position
                renderer.updateRobotVisuals();
                
                // Clear the flag to prevent unnecessary re-runs
                robotStore.clearVisualUpdates();
                
                logger.debug('Visual update completed');
            } catch (error) {
                logger.error('Error updating robot visuals:', error);
            }
        }
    });

    // Effect 2: Start rendering when initialization completes and splash closes
    $effect(() => {
        if (!showSplashScreen && isInitialized && renderer && isRunning) {
            renderer.startRendering();
        }
    });

    // Effect 3: Initialization (only when splash screen closes)
    $effect(() => {
        if (!showSplashScreen && !isInitialized && container) {
            initializeSimulation();
        }
    });

    /**
     * Get the robot model name from the controller store
     * The controller store should handle config parsing and provide the robot model name
     */
    function getRobotModelName(): RobotModelType {
        const defaultModel: RobotModelType = 'ARC1000';
        
        // Basic extraction for now - this should be moved to controller store
        const config = $controller.configuration;
        if (config?.model && robotLoader.isModelSupported(config.model)) {
            return config.model as RobotModelType;
        }
        
        return defaultModel;
    }

    /**
     * Initializes the 3D simulation environment
     * - Creates the renderer
     * - Loads the robot model
     * - Initializes the store
     */
    async function initializeSimulation() {
        if (!container) return;
        if (isInitialized) return;

        try {
            // Use default configuration values directly
            const backgroundColor = '#e5e5e5';
            
            renderer = new Sim3dRenderer(container, {
                backgroundColor,
                showGrid: true,
                gridSize: 2,
                gridDivisions: 20,
                cameraPosition: [0, 0, 2],
                cameraTarget: [0, 0, 0]
            });

            // Get the model name - this should come from controller store
            const modelName = getRobotModelName();
            
            logger.info(`Initializing 3D simulation with model: ${modelName}`);
            
            try {
                // Initialize the model via the store - this now returns the RobotModel directly
                robotModel = await robotStore.loadModel(modelName);
                
                if (!robotModel) {
                    throw new Error(`Failed to initialize model: ${modelName}`);
                }
                
                // Add the robot to the scene
                renderer.setRobotModel(robotModel);
                
                isInitialized = true;
                logger.info('Sim3d initialized successfully');
                
            } catch (modelError) {
                // If model loading fails, try with the default model
                logger.error(`Failed to load model ${modelName}, falling back to default:`, modelError);
                
                try {
                    const defaultModel: RobotModelType = 'ARC1000';
                    
                    // Initialize with default model via the store
                    robotModel = await robotStore.loadModel(defaultModel);
                    
                    if (!robotModel) {
                        throw new Error(`Failed to initialize default model: ${defaultModel}`);
                    }
                    
                    // Add the robot to the scene
                    renderer.setRobotModel(robotModel);
                    
                    isInitialized = true;
                    logger.info('Sim3d initialized with default model');
                    
                } catch (fallbackError) {
                    const errorMessage = fallbackError instanceof Error ? fallbackError.message : String(fallbackError);
                    throw new Error(`Failed to load both specified model and default model: ${errorMessage}`);
                }
            }
        } catch (error) {
            logger.error('Error initializing 3D simulation:', error);
            loadError = error instanceof Error ? error.message : 'Failed to initialize simulation';
        }
    }

    onMount(() => {
        // Initialization will be handled by the effect when showSplashScreen becomes false
    });

    onDestroy(() => {
        // Clean up resources
        if (renderer) {
            renderer.dispose();
            renderer = null;
        }
        
        // Clean up robot model if loaded
        const modelName = robotStore.getModelName();
        if (modelName && robotLoader.isModelSupported(modelName)) {
            robotLoader.disposeModel(modelName as RobotModelType);
            robotModel = null;
        }
        
        // Ensure updates are stopped
        serverStore.set3DSimRunning(false);
        isInitialized = false;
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
