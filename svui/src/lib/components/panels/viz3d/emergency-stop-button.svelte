<script lang="ts">
    import { motionService } from '$lib/services/motion.service';
    import { isSimulationMode } from '$lib/stores/system/index.svelte';
    import { stop } from '$lib/stores/system/runtime.svelte';
    import { roboVizStore } from '$lib/stores/roboViz/index.svelte';
    import { base } from '$app/paths';
    
    // Construct asset path with base path
    const estopImageUrl = `${base}/assets/estop_1.png`;

    // Get the selected group index from roboVizStore
    let selectedGroupIndex = $state(0);
    
    // Update selectedGroupIndex when the store value changes
    $effect(() => {
        selectedGroupIndex = roboVizStore.selectedGroupIndex();
    });

    // Handle quick stop
    async function quickStop() {
        if (isSimulationMode()) {
            // In simulation mode, just pause
            stop();
        } else {
            // In connected mode, send quick stop command
            try {
                await motionService.groupQuickStop(selectedGroupIndex);
            } catch (error) {
                console.error('Failed to send quick stop command:', error);
            }
        }
    }
</script>

<!-- Emergency Stop button -->
<button 
    class="col-span-2 h-16 aspect-square mx-auto rounded-full bg-cover bg-center bg-no-repeat transition-all hover:brightness-110 hover:shadow-lg hover:scale-105 border-0 outline-none focus:outline-none focus:ring-0"
    style="background-image: url('{estopImageUrl}');"
    onclick={quickStop}
    title="Emergency Stop"
    type="button"
>
    <span class="sr-only">Emergency Stop</span>
</button>
