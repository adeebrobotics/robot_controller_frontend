<script lang="ts">
    import { motionService } from '$lib/services/motion.service';
    import { isSimulationMode } from '$lib/stores/system/index.svelte';
    import { stop } from '$lib/stores/system/runtime.svelte';
    import { roboVizStore } from '$lib/stores/roboViz/index.svelte';
    import { base } from '$app/paths';

    // Props
    let { disabled = false } = $props();
    
    // Construct asset path with base path
    const estopImageUrl = `${base}/assets/estop_1.png`;

    // Get the selected group index from roboVizStore
    let selectedGroupIndex = $state(0);
    
    // Update selectedGroupIndex when the store value changes
    $effect(() => {
        selectedGroupIndex = roboVizStore.selectedGroupIndex();
    });

    // Handle emergency stop
    async function emergencyStop() {
        if (disabled) {
            return;
        }
        
        if (isSimulationMode()) {
            // In simulation mode, just pause
            stop();
        } else {
            // In connected mode, send emergency stop command
            try {
                await motionService.emergencyStop();
            } catch (error) {
                console.error('Failed to send emergency stop command:', error);
            }
        }
    }
</script>

<!-- Emergency Stop button - spans 2 columns and 2 rows -->
<button 
    class="col-span-2 row-span-2 w-24 h-24 mx-auto rounded-full bg-cover bg-center bg-no-repeat transition-all duration-75 border-0 outline-none focus:outline-none focus:ring-0 {disabled ? 'opacity-50 cursor-not-allowed' : 'hover:brightness-110 hover:shadow-lg hover:scale-105 active:scale-95 active:brightness-90 active:shadow-inner'}"
    style="background-image: url('{estopImageUrl}');"
    onclick={emergencyStop}
    disabled={disabled}
    title={disabled ? 'Emergency Stop (Disabled - Not Connected)' : 'Emergency Stop'}
    type="button"
>
    <span class="sr-only">Emergency Stop</span>
</button>
