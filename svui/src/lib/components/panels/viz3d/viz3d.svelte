<script lang="ts">
    import { onDestroy } from "svelte";
    import { Viz3dRenderer } from "$lib/painters/viz3d_renderer";
    import { mode } from "mode-watcher";

    import { roboVizStore } from "$lib/stores/roboViz/index.svelte";
    import { connection } from "$lib/stores/system/index.svelte";
    import Viz3dToolbar from "./viz3d-dialog-toolbar.svelte";
    import { controllerStore as controller } from "$lib/stores/controller/index.svelte";
    import { onPositionChange } from "$lib/stores/controller/runtime/status.svelte";
    import { visualizationConfig } from "$lib/config/visualization";
    import { logger } from "$lib/utils/logger";
    import MultiRobotScene from './multi-robot-scene.svelte';

    const { showSplashScreen = false } = $props();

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

        // Rasterize the resolved CSS color and read back explicit sRGB bytes.
        // Returning ctx.fillStyle directly is inconsistent across browsers
        // (Firefox may preserve color() / oklch syntax that Three.Color cannot parse).
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d');
        const computedColor = getComputedStyle(probe).backgroundColor;

        document.body.removeChild(probe);

        if (ctx && computedColor) {
            ctx.fillStyle = computedColor;
            ctx.fillRect(0, 0, 1, 1);
            const [red, green, blue, alpha] = ctx.getImageData(0, 0, 1, 1).data;
            // Unsupported CSS color syntax can leave the canvas transparent;
            // use the app palette's stable fallback instead of returning black.
            if (alpha === 0) return document.documentElement.classList.contains('dark') ? '#0b0d14' : '#f2f3f5';
            return `#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
        }

        return computedColor || '#ffffff';
    }

    let container: HTMLDivElement;
    let renderer = $state<Viz3dRenderer | null>(null);
    let loadError = $state<string | null>(null);
    let isInitialized = $state(false);
    let unsubscribePosition: (() => void) | null = null;
    let initializationGeneration = 0;

    /**
     * ✅ Simplified initialization using controller store
     */
    async function initializeSimulation(generation = initializationGeneration) {
        if (!container) return;
        if (isInitialized) return;

        // Check if configuration is loaded
        const config = controller.configuration();
        if (!config) {
            logger.info("No configuration loaded, skipping initialization");
            return;
        }

        // Multi-group scenes are rendered one model per configured robot so
        // every robot remains visible regardless of which group is selected for jogging.
        if ((config.groups?.length ?? 0) > 1) {
            isInitialized = true;
            return;
        }

        try {
            const selectedGroupIndex = roboVizStore.selectedGroupIndex();
            const group = controller.getGroup(selectedGroupIndex);
            if (!group) {
                throw new Error(`No robot group is configured at index ${selectedGroupIndex}`);
            }
            if (!group.model_name) {
                throw new Error(`Robot group ${selectedGroupIndex} must define model_name`);
            }

            // Resolve background color from CSS theme variables
            const backgroundColor = getThemeBackgroundColor();
            const activeRenderer = new Viz3dRenderer(container, {
                backgroundColor,
                showGrid: false,
                gridSize: 2,
                gridDivisions: 20,
                cameraPosition: [0, 0, 2],
                cameraTarget: [0, 0, 0],
                enableInterpolation: visualizationConfig.enableInterpolation,
                serialDhZUp: 'SerialDH' in group.group_type,
                // Bind the renderer to the store's precomputed orientation snapshot.
                getLatestOrientations: () => roboVizStore.getLatestOrientations(),
            });
            renderer = activeRenderer;

            logger.info(`Initializing 3D simulation with model: ${group.model_name}`);

            try {
                // The selected controller group is the model-loading contract.
                await roboVizStore.loadModel(group);

                // A config/group change may have started another initialization
                // while this model's assets were loading. Ignore this result.
                if (generation !== initializationGeneration || renderer !== activeRenderer) {
                    return;
                }

                if (!roboVizStore.currentModel()) {
                    throw new Error(`Failed to initialize model: ${group.model_name}`);
                }

                // ✅ One-time setup only (no model dependency in renderer)
                // Apply the configured robot base translation, matching the
                // multi-robot scene, instead of leaving this model at origin.
                const robotRoot = roboVizStore.currentModel()!.getObject3D();
                robotRoot.position.set(
                    (group.pos?.[0] ?? 0) / 1000,
                    (group.pos?.[1] ?? 0) / 1000,
                    (group.pos?.[2] ?? 0) / 1000
                );
                robotRoot.rotation.set(
                    (group.pos?.[3] ?? 0) * Math.PI / 180,
                    (group.pos?.[4] ?? 0) * Math.PI / 180,
                    (group.pos?.[5] ?? 0) * Math.PI / 180,
                    'ZYX'
                );
                activeRenderer.setupRobotVisuals(roboVizStore.currentModel()!);

                // Setup conveyors and containers
                const conveyors = controller.getConveyors();
                const containers = controller.getContainers();
                const cameras = controller.getCameras();
                activeRenderer.setupWorkspaceObjects(conveyors, containers, cameras, config.workspace_models ?? []);

                activeRenderer.startRendering();
                logger.info("Sim3d initialized successfully");
                isInitialized = true;

                // Subscribe to telemetry position changes to drive smooth interpolation
                if (!unsubscribePosition) {
                    unsubscribePosition = onPositionChange(() => {
                        if (renderer === activeRenderer && isInitialized) {
                            const orientations = roboVizStore.getLatestOrientations();
                            if (orientations) {
                                activeRenderer.updateOrientations(orientations);
                            }
                        }
                    });
                }
            } catch (modelError) {
                // If model loading fails, set the error state
                const errorMessage =
                    modelError instanceof Error
                        ? modelError.message
                        : String(modelError);
                logger.error(
                    `Failed to load model ${group.model_name}:`,
                    errorMessage,
                );
                throw new Error(`Failed to load model: ${errorMessage}`);
            }
        } catch (error) {
            if (generation !== initializationGeneration) return;
            logger.error("Error initializing 3D simulation:", error);
            loadError =
                error instanceof Error
                    ? error.message
                    : "Failed to initialize simulation";
        }
    }

    // Track config and selected group to detect model input changes.
    let lastConfig = $state<any>(null);
    let lastSelectedGroupIndex = $state<number | null>(null);

    // Watch for configuration or selected-group changes and re-initialize.
    $effect(() => {
        const currentConfig = controller.configuration();
        const selectedGroupIndex = roboVizStore.selectedGroupIndex();

        if (
            currentConfig &&
            (currentConfig !== lastConfig || selectedGroupIndex !== lastSelectedGroupIndex)
        ) {
            logger.info("Visualization config or group changed, re-initializing");
            const generation = ++initializationGeneration;

            // Clean up existing renderer if it exists
            if (unsubscribePosition) {
                unsubscribePosition();
                unsubscribePosition = null;
            }
            if (renderer) {
                renderer.dispose();
                renderer = null;
            }

            // Reset state for re-initialization
            isInitialized = false;
            loadError = null;
            lastConfig = currentConfig;
            lastSelectedGroupIndex = selectedGroupIndex;

            // Re-initialize if we have container
            if (container) {
                initializeSimulation(generation);
            }
        }
    });

    // Keep the live renderer in sync with UI settings changes without requiring
    // the scene or robot model to be re-created.
    $effect(() => {
        const enableInterpolation = visualizationConfig.enableInterpolation;
        if (renderer) {
            renderer.setInterpolationEnabled(enableInterpolation);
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
        const cameras = controller.getCameras();
        const fixedModels = controller.configuration()?.workspace_models ?? [];

        // Update workspace objects when config changes
        if (conveyors || containers || cameras) {
            renderer.setupWorkspaceObjects(conveyors || [], containers || [], cameras || [], fixedModels);
        }
    });

    onDestroy(() => {
        initializationGeneration += 1;
        if (unsubscribePosition) {
            unsubscribePosition();
            unsubscribePosition = null;
        }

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
            {#if (controller.configuration()?.groups?.length ?? 0) > 1}
                <MultiRobotScene
                    groups={controller.configuration()?.groups ?? []}
                    conveyors={controller.getConveyors()}
                    containers={controller.getContainers()}
                    cameras={controller.getCameras()}
                    workspaceModels={controller.configuration()?.workspace_models ?? []}
                />
            {/if}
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
                        {:else if !controller.getGroup(roboVizStore.selectedGroupIndex())?.model_name}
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
                                        Set model_name on the selected robot
                                        group to load its visualization.
                                    </p>
                                </div>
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
                        const generation = ++initializationGeneration;
                        initializeSimulation(generation);
                    }}
                >
                    Retry
                </button>
            </div>
        </div>
    {/if}
</div>
