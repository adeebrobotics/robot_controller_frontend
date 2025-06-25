<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import { Badge } from "$lib/components/ui/badge";
    import { Sim3dRenderer } from "$lib/painters/sim3d_renderer";
    import { robotLoader } from "$lib/services/robot_loader";
    import type { RobotModelType } from "$lib/services/robot_loader";
    import { 
        currentModel, 
        modelName, 
        partOrientations, 
        selectedGroupIndex,
        robotModelStore
    } from "$lib/stores/robotModel";
    import { systemStore, isRunning, isConnected } from '$lib/stores/system/index.svelte/index.svelte';
    import Sim3dToolbar from "./sim3d-toolbar.svelte";
    import { controller } from "$lib/stores/controller";
    import { logger } from '$lib/utils/logger';

    const { showSplashScreen = false } = $props();

    let container: HTMLDivElement;
    let renderer = $state<Sim3dRenderer | null>(null);
    let loadError = $state<string | null>(null);
    let isInitialized = $state(false);

    // Effect: Update robot visuals when position or part orientations change
    $effect(() => {
        if (!isInitialized || !$isRunning || !renderer || !$partOrientations) return;
        
        try {
            renderer.updateRobotVisuals($partOrientations);
            logger.debug('Robot visuals updated from position change');
        } catch (error) {
            logger.error('Error updating robot visuals:', error);
        }
    });

    // Effect: Start/stop rendering and position tracking based on simulation state
    $effect(() => {
        if (!isInitialized || !renderer) return;
        
        if (!showSplashScreen && $isRunning) {
            // Start rendering and position tracking when simulation is running
            renderer.startRendering();
            robotModelStore.startPositionTracking();
            logger.info('Simulation started: rendering and position tracking enabled');
        } else {
            // Stop position tracking when simulation is stopped
            robotModelStore.stopPositionTracking();
            logger.info('Simulation stopped: position tracking disabled');
        }
    });
    
    // Effect: Update renderer when model or part orientations change
    $effect(() => {
        if (isInitialized && renderer && $currentModel && $partOrientations) {
            renderer.updateRobotVisuals($partOrientations);
            logger.debug('Renderer updated with new model or orientations');
        }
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
            
            renderer = new Sim3dRenderer(container, {
                backgroundColor,
                showGrid: true,
                gridSize: 2,
                gridDivisions: 20,
                cameraPosition: [0, 0, 2],
                cameraTarget: [0, 0, 0]
            });

            // ✅ Get model name from controller store
            const modelName = controller.getRobotModelName();
            
            logger.info(`Initializing 3D simulation with model: ${modelName}`);
            
            try {
                // Initialize the model via the store
                await robotModelStore.loadModel(modelName);
                
                if (!$currentModel) {
                    throw new Error(`Failed to initialize model: ${modelName}`);
                }
                
                // ✅ One-time setup only (no model dependency in renderer)
                renderer.setupRobotVisuals($currentModel);
                
                isInitialized = true;
                logger.info('Sim3d initialized successfully');
                
            } catch (modelError) {
                // If model loading fails, try with the default model
                logger.error(`Failed to load model ${modelName}, falling back to default:`, modelError);
                
                try {
                    const defaultModel: RobotModelType = 'ARC1000';
                    
                    await robotModelStore.loadModel(defaultModel);
                    
                    if (!$currentModel) {
                        throw new Error(`Failed to initialize default model: ${defaultModel}`);
                    }
                    
                    // ✅ One-time setup with fallback model
                    renderer.setupRobotVisuals($currentModel);
                    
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
        // ✅ Initialize immediately when component mounts
        if (container) {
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
        robotModelStore.reset();
        
        // Ensure updates are stopped
        systemStore.update(state => ({ ...state, is3DSimRunning: false }));
        isInitialized = false;
    });
</script>

<div class="bg-muted/50 relative flex w-full h-full flex-col rounded-xl">
    <Badge variant="outline" class="absolute right-3 top-3">
        run: {$isRunning}
        {#if loadError}
            <span class="text-destructive">Error: {loadError}</span>
        {:else if $systemStore.isConnected}
            {$systemStore.isSimulationMode ? '3D Simulation' : '3D View'}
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
            <Sim3dToolbar />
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
