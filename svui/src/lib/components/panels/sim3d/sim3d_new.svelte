<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import { Badge } from "$lib/components/ui/badge";
    import { Sim3dRenderer } from "$lib/painters/sim3d_renderer";
    import { robotLoader } from "$lib/services/robot_loader";
    import {
        sim3dStore,
        isConnected,
        isSimulationMode,
        getModelParam
    } from "$lib/stores/sim3d";
    import type { RobotState } from "$lib/robo_models/interfaces/robot_model";
    import type { RobotModel } from "$lib/robo_models/interfaces/robot_model";
    import type { ARC1000State } from "$lib/robo_models/ARC1000/ARC1000_types";
    import { toARC1000State } from "$lib/robo_models/ARC1000/ARC1000_types";

    let container: HTMLDivElement;
    let renderer: Sim3dRenderer | null = null;
    let robotModel: RobotModel | null = null;
    let loadError: string | null = null;
    
    // Track the last state to detect actual changes
    let lastState: {
        jointAngles?: number[],
        endEffectorPosition?: Vector3,
        rzAngle?: number
    } = {};

    // Import Vector3 for type definition
    import { Vector3 } from 'three';
    
    /**
     * This reactive statement will only run when the store's modelParams or modelType changes.
     * It includes change detection to prevent unnecessary updates to the kinematic model.
     */
    $: if (robotModel && $sim3dStore.modelType) {
        // Get current parameters from the store
        const currentParams = $sim3dStore.modelParams;
        
        // Create a generic RobotState directly using the store's modelParams
        const state: RobotState = {
            modelParams: currentParams,
            modelType: $sim3dStore.modelType
        };
        
        // For ARC1000 model, we can use the type conversion helper for better type safety
        if ($sim3dStore.modelType === 'ARC1000') {
            // This converts the generic state to an ARC1000-specific state
            const arc1000State = toARC1000State(state);
            
            // Check if any relevant parameters have actually changed
            const jointAnglesChanged = !lastState.jointAngles ||
                !arc1000State.jointAngles.every((angle, i) => angle === lastState.jointAngles?.[i]);
                
            const positionChanged = !lastState.endEffectorPosition ||
                !arc1000State.endEffectorPosition.equals(lastState.endEffectorPosition);
                
            const rzAngleChanged = lastState.rzAngle !== arc1000State.rzAngle;
            
            // Only update if something has actually changed
            if (jointAnglesChanged || positionChanged || rzAngleChanged) {
                console.debug('ARC1000 state updated - changes detected:', {
                    jointAnglesChanged,
                    positionChanged,
                    rzAngleChanged
                });
                
                // Update the robot model with the current state
                robotModel.updateKinematics(state);
                
                // Explicitly trigger a visual update since we've detected changes
                if (renderer) {
                    renderer.updateRobotVisuals();
                }
                
                // Update our last state tracker
                lastState = {
                    jointAngles: [...arc1000State.jointAngles],
                    endEffectorPosition: arc1000State.endEffectorPosition.clone(),
                    rzAngle: arc1000State.rzAngle
                };
            } else {
                console.debug('ARC1000 state unchanged - skipping update');
            }
        } else {
            // For other model types, we would implement similar change detection
            // For now, just update the model
            robotModel.updateKinematics(state);
            
            // Explicitly trigger a visual update
            if (renderer) {
                renderer.updateRobotVisuals();
            }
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
        if (!container) return;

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
                cameraTarget: [0, 0, 0],
                // Set to false to prevent continuous updates in the animation loop
                // We'll handle updates explicitly when parameters change
                continuousUpdates: false
            });

            // Load the robot model using the RobotLoader service
            const modelType = 'ARC1000';
            robotModel = await robotLoader.loadModel(modelType);
            
            // Initialize the store with the model type
            sim3dStore.initializeModel(modelType);
            
            // Add the robot to the scene
            renderer.setRobotModel(robotModel);
            
            // Start rendering
            renderer.startRendering();

            // Connect to the robot controller (simulation mode by default)
            sim3dStore.connect();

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
        if (robotModel) {
            robotLoader.disposeModel('ARC1000');
            robotModel = null;
        }
        sim3dStore.disconnect();
    });
</script>

<div class="bg-muted/50 relative flex w-full h-full flex-col rounded-xl">
    <Badge variant="outline" class="absolute right-3 top-3">
        {#if loadError}
            <span class="text-destructive">Error: {loadError}</span>
        {:else if $isConnected}
            {$isSimulationMode ? '3D Simulation' : '3D View'}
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
                    on:click={() => {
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