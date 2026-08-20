<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import { Badge } from "$lib/components/ui/badge";
    import { DEBUG } from "$lib/config/debug";
    import { Viz3dRenderer } from "$lib/painters/viz3d_renderer";
    import { mode } from "mode-watcher";

    import type { RobotModelInput, RobotModelType } from "$lib/services/robot_loader";
    import { roboVizStore } from "$lib/stores/roboViz/index.svelte";
    import type { RobotPartOrientations } from "$lib/robo_models/interfaces/robot_model";
    import { isRunning, connection } from "$lib/stores/system/index.svelte";
    import { start, stop } from "$lib/stores/system/runtime.svelte";
    // import Viz3dToolbar from "./viz3d-toolbar.svelte";
    import Viz3dToolbar from "./viz3d-dialog-toolbar.svelte";
    import { controllerStore as controller } from "$lib/stores/controller/index.svelte";
    import { logger } from "$lib/utils/logger";
    import { DeltaConfig, type DeltaParams, deltaRobotConfigFromGroup } from "$lib/robo_models/delta/delta_config";

    const { showSplashScreen = false } = $props();
    const DEFAULT_MODEL_NAME = "Adeeb-D1000Z";

    /**
     * Get the 3D-scene background color from the shadcn theme.
     * Uses a temporary element to force the browser to resolve oklch to RGB.
     */
    function getThemeBackgroundColor(): string {
        const probe = document.createElement('div');
        probe.className = 'bg-background';
        // Position off-screen but keep it rendered so styles are computed
        probe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;visibility:hidden;';
        document.body.appendChild(probe);
        
        // Use canvas to convert any CSS color (including oklch) to RGB/hex
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d');
        const computedColor = getComputedStyle(probe).backgroundColor;
        
        document.body.removeChild(probe);
        
        if (ctx && computedColor) {
            ctx.fillStyle = computedColor;
            // fillStyle will convert oklch to rgb/hex format
            return ctx.fillStyle;
        }
        
        return computedColor || '#ffffff';
    }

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
            if (DEBUG) console.log("Robot visuals updated");
        } catch (error) {
            console.error("Error updating robot visuals:", error);
        }
    }

    function handleSimulationStateChange() {
        if (!isInitialized || !renderer || showSplashScreen) return;

        if (isRunning.current) {
            roboVizStore.startPositionTracking();
            if (DEBUG)
                console.log(
                    "Simulation started: rendering and position tracking enabled",
                );
        } else {
            roboVizStore.stopPositionTracking();
            if (DEBUG)
                console.log("Simulation stopped: position tracking disabled");
        }
    }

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

        // Check if configuration is loaded
        const config = controller.configuration();
        if (!config) {
            logger.info("No configuration loaded, skipping initialization");
            return;
        }

        try {
            // Resolve background color from CSS theme variables
            const backgroundColor = getThemeBackgroundColor();
            renderer = new Viz3dRenderer(container, {
                backgroundColor,
                showGrid: false,
                gridSize: 2,
                gridDivisions: 20,
                cameraPosition: [0, 0, 2],
                cameraTarget: [0, 0, 0],
            });

            // Build model input using selected group config when available
            let modelInput: RobotModelInput = DeltaConfig;
            const selectedGroupIndex = roboVizStore.selectedGroupIndex();
            const group = controller.getGroup(selectedGroupIndex) || controller.getGroup(0);
            const modelName: RobotModelType = controller.getRobotModelName() || DEFAULT_MODEL_NAME;

            if (group?.group_type && 'Delta' in group.group_type) {
                modelInput = deltaRobotConfigFromGroup(group);
            } else {
                modelInput = modelName;
            }

            logger.info(`Initializing 3D simulation with model: ${modelName}`);

            try {
                // Initialize the model via the store
                await roboVizStore.loadModel(modelInput);

                if (!roboVizStore.currentModel()) {
                    throw new Error(`Failed to initialize model: ${modelName}`);
                }

                // ✅ One-time setup only (no model dependency in renderer)
                renderer.setupRobotVisuals(roboVizStore.currentModel()!);

                // Setup conveyors and containers
                const conveyors = controller.getConveyors();
                const containers = controller.getContainers();
                renderer.setupWorkspaceObjects(conveyors, containers);

                renderer.startRendering();
                logger.info("Sim3d initialized successfully");
                isInitialized = true;
            } catch (modelError) {
                // If model loading fails, set the error state
                const errorMessage =
                    modelError instanceof Error
                        ? modelError.message
                        : String(modelError);
                logger.error(
                    `Failed to load model ${modelName}:`,
                    errorMessage,
                );
                throw new Error(`Failed to load model: ${errorMessage}`);
            }
        } catch (error) {
            logger.error("Error initializing 3D simulation:", error);
            loadError =
                error instanceof Error
                    ? error.message
                    : "Failed to initialize simulation";
        }
    }

    onMount(() => {
        // ✅ Initialize immediately when component mounts
        if (container) {
            initializeSimulation();
        }
    });

    // Track config to detect changes
    let lastConfig = $state<any>(null);

    // Watch for configuration changes and re-initialize when needed
    $effect(() => {
        const currentConfig = controller.configuration();

        // Config changed (loaded, reloaded, or updated)
        if (currentConfig && currentConfig !== lastConfig) {
            logger.info("Configuration changed, re-initializing visualization");

            // Clean up existing renderer if it exists
            if (renderer) {
                renderer.dispose();
                renderer = null;
            }

            // Reset state for re-initialization
            isInitialized = false;
            loadError = null;
            lastConfig = currentConfig;

            // Re-initialize if we have container
            if (container) {
                initializeSimulation();
            }
        }
    });

    // Watch for theme/mode changes and update the 3D scene background
    $effect(() => {
        // Read mode.current to subscribe to changes
        const _currentMode = mode.current;
        
        if (renderer) {
            // Defer to next frame so the .dark class has been applied to the DOM
            // before we read the computed background color
            requestAnimationFrame(() => {
                if (renderer) {
                    renderer.updateBackgroundColor(getThemeBackgroundColor());
                }
            });
        }
    });

    // Watch for workspace object changes (conveyors/containers) and update
    $effect(() => {
        if (!isInitialized || !renderer) return;

        const conveyors = controller.getConveyors();
        const containers = controller.getContainers();

        // Update workspace objects when config changes
        if (conveyors || containers) {
            renderer.setupWorkspaceObjects(conveyors || [], containers || []);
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
    <div class="flex-1 overflow-hidden">
        <!-- 3D Simulation container -->
        <div bind:this={container} class="w-full h-full align-left">
            <!-- The 3D scene will be rendered here by Three.js -->
            {#if !isInitialized && !loadError}
                <div class="absolute inset-0 flex items-center justify-center">
                    <div class="text-center p-4 rounded-lg">
                        {#if !connection.lastHeartbeatTstamp()}
                            <p class="text-lg font-semibold">
                                Not connected to server
                            </p>
                            <p class="text-muted-foreground">
                                Please connect to the server to load the robot
                                visualization.
                            </p>
                        {:else if !controller.getGroups() || controller.getGroups().length === 0 || !controller.getGroups()[0].model_name}
                            <div class="text-center space-y-4">
                                <div
                                    class="text-yellow-600 dark:text-yellow-400"
                                >
                                    <svg
                                        class="w-12 h-12 mx-auto mb-2"
                                        fill="currentColor"
                                        viewBox="0 0 20 20"
                                    >
                                        <path
                                            fill-rule="evenodd"
                                            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                                            clip-rule="evenodd"
                                        ></path>
                                    </svg>
                                </div>
                                <div>
                                    <p
                                        class="text-lg font-semibold text-yellow-700 dark:text-yellow-300"
                                    >
                                        Warning: No Robot Model Found
                                    </p>
                                    <p class="text-muted-foreground mt-1">
                                        No robot model is configured in the
                                        current setup.
                                    </p>
                                </div>
                                <button
                                    class="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                                    onclick={async () => {
                                        try {
                                            const success =
                                                controller.setRobotModelName(
                                                    "Adeeb-D1000Z",
                                                );
                                            if (success) {
                                                // Trigger re-initialization of the visualization
                                                isInitialized = false;
                                                loadError = null;
                                            } else {
                                                loadError =
                                                    "Failed to set robot model to Adeeb-D1000Z";
                                            }
                                        } catch (error) {
                                            const errorMessage =
                                                error instanceof Error
                                                    ? error.message
                                                    : String(error);
                                            loadError = `Error setting robot model: ${errorMessage}`;
                                        }
                                    }}
                                >
                                    Load Default Model (Adeeb-D1000Z)
                                </button>
                                <p class="text-xs text-muted-foreground">
                                    Or load a robot configuration to specify a
                                    different model.
                                </p>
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
    </div>

    {#if loadError}
        <div
            class="absolute inset-0 flex items-center justify-center bg-background/80"
        >
            <div
                class="text-destructive text-center p-4 rounded-lg bg-background/95 shadow-lg"
            >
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
