<script lang="ts">
    import * as Resizable from "$lib/components/ui/resizable";
    import EtherCAT from "$lib/components/panels/ethercat/ethercat.svelte";

    import ServerState from "$lib/components/panels/server_state/server_state.svelte";
    import Settings from "$lib/components/panels/settings/settings.svelte";
    import Scripting from "$lib/components/panels/scripting/scripting.svelte";
    // import Documentation from "$lib/components/panels/documentation/documentation.svelte";
    import Viz3D from "$lib/components/panels/viz3d/viz3d.svelte";
    import Jog from "$lib/components/panels/jog/jog.svelte";
    import SysTray from "$lib/components/panels/systray/systray.svelte";
    import SplashScreen from "$lib/components/splash/splash_screen.svelte";
    
    import { ui } from "$lib/stores/system/ui.svelte";
    import { config } from "$lib/stores/controller/config.svelte";

    let leftPaneSize = 39; // Default size percentage for the left pane (increased by 30%)
    let maxLeftPaneSize = 90; // Maximum size percentage for the left pane
    
    // State for splash screen visibility
    let showSplashScreen = $state(true);
    

</script>

<div class="flex h-full">
    <Resizable.PaneGroup direction="horizontal" class="w-full h-full">
        <!-- Left sidebar pane - collapsible based on activePanel -->
        <!-- https://next.paneforge.com/docs/examples/conditional-panes -->
        {#if ui.activePanel()}
            <Resizable.Pane 
                defaultSize={leftPaneSize}
                maxSize={maxLeftPaneSize}
                collapsible={true}
                collapsedSize={0}
                order={0}
                style="min-width: 520px;"
            >
                <div class="left-sp p-2 h-full overflow-auto">
                    <div class="relative flex-col items-start gap-8 md:flex h-full">
                    <!-- Keep panels mounted and toggle visibility with CSS to prevent re-mounting -->
                    <div style:display={ui.isPanel('scripting') ? 'block' : 'none'} class="w-full h-full">
                        <Scripting />
                    </div>

                    <div style:display={ui.isPanel('settings') ? 'block' : 'none'} class="w-full h-full">
                        <Settings />
                    </div>

                    <div style:display={ui.isPanel('jog') ? 'block' : 'none'} class="w-full h-full">
                        {#key config.configuration()}
                            <Jog />
                        {/key}
                    </div>

                    <div style:display={ui.isPanel('server_state') ? 'block' : 'none'} class="w-full h-full">
                        <ServerState />
                    </div>

                    <div style:display={ui.isPanel('ethercat') ? 'block' : 'none'} class="w-full h-full">
                        <EtherCAT />
                    </div>

                    </div>
                </div>
            </Resizable.Pane>
            <Resizable.Handle withHandle />
        {/if}
        <!-- Right content pane - always shown -->
        <Resizable.Pane class="flex-1" order={1}>
            <Resizable.PaneGroup direction="vertical" class="h-full">
                <!-- Viz3D section - takes remaining space -->
                <Resizable.Pane defaultSize={75} minSize={50} order={0}>
                    <div class="p-2 pb-0 h-full overflow-auto">
                        <Viz3D showSplashScreen={showSplashScreen} />
                    </div>
                </Resizable.Pane>
                
                <Resizable.Handle withHandle />
                
                <!-- SysTray section - min 100px, default 200px or 25% -->
                <Resizable.Pane 
                    defaultSize={25} 
                    minSize={15}
                    maxSize={60}
                    order={1}
                    class="min-h-[100px]"
                    style="min-height: 100px;"
                >
                    <div class="p-2 pt-2 h-full">
                        <SysTray />
                    </div>
                </Resizable.Pane>
            </Resizable.PaneGroup>
        </Resizable.Pane>
    </Resizable.PaneGroup>
</div>

<!-- Splash Screen -->
<SplashScreen visible={showSplashScreen} onclose={() => showSplashScreen = false} />

<style lang="postcss">
    @reference "tailwindcss";
</style>

