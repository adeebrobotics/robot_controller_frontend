<script lang="ts">
    import * as Resizable from "$lib/components/ui/resizable";

    
    import ServerState from "$lib/components/panels/server_state/server_state.svelte";
    import Settings from "$lib/components/panels/settings/settings.svelte";
    import Scripting from "$lib/components/panels/scripting/scripting.svelte";
    // import Documentation from "$lib/components/panels/documentation/documentation.svelte";
    // import Viz3D from "$lib/components/panels/viz3d/viz3d.svelte";
    // import Jog from "$lib/components/panels/jog/jog.svelte";
    import Console from "$lib/components/panels/console/console.svelte";
    import SplashScreen from "$lib/components/splash/splash_screen.svelte";
    
    import { activePanel } from "$lib/stores/navigation.svelte";

    let leftPaneSize = 30; // Default size percentage for the left pane
    let minLeftPaneSize = 20; // Minimum size percentage for the left pane
    let maxLeftPaneSize = 90; // Maximum size percentage for the left pane
    
    // State for splash screen visibility
    let showSplashScreen = $state(true);

</script>

<div class="flex h-full">
    <Resizable.PaneGroup direction="horizontal" class="w-full h-full">
        <!-- Left sidebar pane - collapsible based on activePanel -->
        <!-- https://next.paneforge.com/docs/examples/conditional-panes -->
        {#if activePanel()}
            <Resizable.Pane 
                defaultSize={leftPaneSize}
                collapsible={true}
                collapsedSize={0}
                order={0}
            >
                <div class="left-sp p-2 h-full overflow-auto">
                    <div class="relative flex-col items-start gap-8 md:flex">
                         {#if activePanel() === 'settings'}
                          <Settings />
                        {:else if activePanel() === 'scripting'}
                            <Scripting />
                        {:else if activePanel() === 'jog'}
                            <!-- <Jog /> -->
                        {:else if activePanel() === 'documentation'} 
                            <!-- <Documentation /> -->
                        {:else if activePanel() === 'server_state'} 
                            <ServerState />
                        {/if}
                    </div>
                </div>
            </Resizable.Pane>
            <Resizable.Handle withHandle />
        {/if}
        <!-- Right content pane - always shown -->
        <Resizable.Pane class="flex-1" order={1}>
            <div class="right-sp flex flex-col h-full">
                <!-- Output section - takes all available height except console -->
                <div class="p-2 pb-0 flex-1 overflow-auto">
                    <!-- <Sim3D showSplashScreen={showSplashScreen} /> -->
                </div>
                <!-- Console section - fixed at bottom -->
                <div class="p-2 pt-2">
                    <Console />
                </div>
            </div>
        </Resizable.Pane>
    </Resizable.PaneGroup>
</div>

<!-- Splash Screen -->
<SplashScreen visible={showSplashScreen} onclose={() => showSplashScreen = false} />

<style lang="postcss">
    @reference "tailwindcss";
    
    :global(.collapsed) {
        width: 0 !important;
        min-width: 0 !important;
        overflow: hidden;
    }
</style>