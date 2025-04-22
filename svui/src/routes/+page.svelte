<script lang="ts">
    import Settings from "$lib/components/panels/settings/settings.svelte";
    import Console from "$lib/components/panels/console/console.svelte";
    import Scripting from "$lib/components/panels/scripting/scripting.svelte";
    import Documentation from "$lib/components/panels/documentation/documentation.svelte";
    import ServerState from "$lib/components/panels/server_state/server_state.svelte";
    import Sim3D from "$lib/components/panels/sim3d/sim3d.svelte";
    import Jog from "$lib/components/panels/jog/jog.svelte";
    import SplashScreen from "$lib/components/splash/splash_screen.svelte";
    import * as Resizable from "$lib/components/ui/resizable";
    import { activePanel } from "$lib/stores/navigation.js";
    import { onMount } from "svelte";

    let leftPaneSize = 30; // Default size percentage for the left pane
    let minLeftPaneSize = 20; // Minimum size percentage for the left pane
    let maxLeftPaneSize = 90; // Maximum size percentage for the left pane
    
    // State for splash screen visibility
    let showSplashScreen = true;
</script>

<div class="flex h-full">
    {#if $activePanel}
        <Resizable.PaneGroup direction="horizontal" class="w-full h-full">
            <!-- Left sidebar pane -->
            <Resizable.Pane defaultSize={leftPaneSize} minSize={minLeftPaneSize} maxSize={maxLeftPaneSize}>
                <div class="left-sp p-2 h-full overflow-auto">
                    <div class="relative flex-col items-start gap-8 md:flex">
                        {#if $activePanel === 'settings'}
                            <Settings />
                        {:else if $activePanel === 'scripting'}
                            <Scripting />
                        {:else if $activePanel === 'jog'}
                            <Jog />
                        {:else if $activePanel === 'documentation'} 
                            <Documentation />
                        {:else if $activePanel === 'server_state'}
                            <ServerState />
                        {/if}
                    </div>
                </div>
            </Resizable.Pane>
            <Resizable.Handle withHandle />
            <!-- Right content pane -->
            <Resizable.Pane class="flex-1">
                <div class="right-sp flex flex-col h-full">
                    <!-- Output section - takes all available height except console -->
                    <div class="p-2 pb-0 flex-1 overflow-auto">
                        <Sim3D />
                    </div>
                    <!-- Console section - fixed at bottom -->
                    <div class="p-2 pt-2">
                        <Console />
                    </div>
                </div>
            </Resizable.Pane>
        </Resizable.PaneGroup>
    {:else}
        <div class="right-sp flex flex-col w-full h-full">
            <!-- Output section - takes all available height except console -->
            <div class="p-2 pb-0 flex-1 overflow-auto">
                <Sim3D />
            </div>
            <!-- Console section - fixed at bottom -->
            <div class="p-2 pt-2">
                <Console />
            </div>
        </div>
    {/if}
</div>

<!-- Splash Screen -->
<SplashScreen bind:visible={showSplashScreen} />

<style lang="postcss">
    @reference "tailwindcss";
</style>