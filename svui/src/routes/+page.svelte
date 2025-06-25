<script lang="ts">
    import * as Resizable from "$lib/components/ui/resizable";
    import { activePanel } from "$lib/stores/navigation.svelte";
    // import { systemStore as system } from '$lib/stores/system';
    
    /** Panels on the left pane */
    // import Settings from "$lib/components/panels/settings/settings.svelte";
    // import Console from "$lib/components/panels/console/console.svelte";
    // import Scripting from "$lib/components/panels/scripting/scripting.svelte";
    // import Documentation from "$lib/components/panels/documentation/documentation.svelte";
    // import ServerState from "$lib/components/panels/server_state/server_state.svelte";
    // import Sim3D from "$lib/components/panels/sim3d/sim3d.svelte";
    // import Jog from "$lib/components/panels/jog/jog.svelte";
    
    import SplashScreen from "$lib/components/splash/splash_screen.svelte";

    let leftPaneSize = 30; // Default size percentage for the left pane
    let minLeftPaneSize = 20; // Minimum size percentage for the left pane
    let maxLeftPaneSize = 90; // Maximum size percentage for the left pane
    
    // State for splash screen visibility
    let showSplashScreen = $state(true);

</script>



<!-- Splash Screen -->
<!-- <SplashScreen visible={showSplashScreen} onclose={() => showSplashScreen = false} /> -->

<style lang="postcss">
    @reference "tailwindcss";
    
    :global(.collapsed) {
        width: 0 !important;
        min-width: 0 !important;
        overflow: hidden;
    }
</style>