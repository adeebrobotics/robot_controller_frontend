<script lang="ts">
    import { connection } from "$lib/stores/system/index.svelte";
    import Viz3dToolbar from "./viz3d-dialog-toolbar.svelte";
    import { controllerStore as controller } from "$lib/stores/controller/index.svelte";
    import MultiRobotScene from './multi-robot-scene.svelte';

    const { showSplashScreen = false } = $props();

    // MultiRobotScene is the single rendering path for both one- and
    // multi-robot configurations. Keying it by the config makes a changed
    // robot configuration recreate the renderer and reload the models.
    let config = $derived(controller.configuration());
    let groups = $derived(config?.groups ?? []);
    let isInitialized = $derived(groups.length > 0);
    let hasModel = $derived(groups.some((group) => Boolean(group.model_name)));
</script>

<div class="bg-muted/50 relative flex w-full h-full flex-col rounded-xl">
    <div class="flex-1 overflow-hidden">
        {#if groups.length > 0}
            {#key config}
                <MultiRobotScene
                    groups={groups}
                    conveyors={controller.getConveyors()}
                    containers={controller.getContainers()}
                    cameras={controller.getCameras()}
                    workspaceModels={config?.workspace_models ?? []}
                />
            {/key}
        {/if}

        {#if !isInitialized}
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
                    {:else if !hasModel}
                        <div class="text-center space-y-4">
                            <div class="text-yellow-600 dark:text-yellow-400">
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
                                <p class="text-lg font-semibold text-yellow-700 dark:text-yellow-300">
                                    Warning: No Robot Model Found
                                </p>
                                <p class="text-muted-foreground mt-1">
                                    Set model_name on a robot group to load its visualization.
                                </p>
                            </div>
                        </div>
                    {/if}
                </div>
            </div>
        {/if}

        {#if isInitialized}
            <Viz3dToolbar />
        {/if}
    </div>
</div>
