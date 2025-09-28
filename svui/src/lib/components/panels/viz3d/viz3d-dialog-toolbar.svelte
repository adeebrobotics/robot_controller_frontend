<script lang="ts">
    import { Button } from '$lib/components/ui/button';
    import { isRunning, connection } from '$lib/stores/system/index.svelte';
    import { start, stop } from '$lib/stores/system/runtime.svelte';
    import { Play, Pause, Settings, RotateCcw, Eye, EyeOff, X } from '@lucide/svelte';
    import EmergencyStopButton from './estop-button.svelte';
    
    // Simple component state
    let isVisible = $state(true);

    // Handle toggle simulation
    function toggleSimulation() {
        console.log('toggleSimulation called');
        if (isRunning.current) {
            stop();
        } else {
            start();
        }
    }

    // Sample button functions
    function handleSettings() {
        console.log('Settings clicked');
    }

    function handleReset() {
        console.log('Reset clicked');
    }

    function handleToggleVisibility() {
        console.log('Toggle visibility clicked');
    }
    
    function closeDialog() {
        isVisible = false;
    }
    
    function showDialog() {
        isVisible = true;
    }
</script>

<!-- Toggle button to show dialog when hidden -->
{#if !isVisible}
    <button 
        class="absolute top-4 right-4 bg-primary/90 hover:bg-primary text-primary-foreground rounded-full p-2 shadow-lg backdrop-blur-sm transition-all hover:scale-105 z-20"
        onclick={showDialog}
        title="Show Controls"
    >
        <Settings class="h-5 w-5" />
    </button>
{/if}

<!-- Dialog-style toolbar overlay - simple CSS positioning -->
{#if isVisible}
    <div 
        class="absolute top-12 right-4 w-44 bg-background/95 backdrop-blur-md rounded-xl shadow-2xl border border-border/50 p-4 select-none z-15"
        role="dialog"
        aria-label="3D Simulation Controls"
        tabindex="0"
    >
        <!-- Dialog header with title and close button -->
        <div class="flex items-center justify-between mb-3 pb-2 border-b border-border/30">
            <h3 class="text-sm font-semibold text-foreground">Controls</h3>
            <Button 
                variant="ghost" 
                size="icon" 
                class="h-6 w-6 hover:bg-destructive/10 hover:text-destructive"
                onclick={closeDialog}
                title="Hide Controls"
            >
                <X class="h-4 w-4" />
            </Button>
        </div>

        <!-- Control buttons in a more spacious layout -->
        <div class="space-y-3">
            <!-- Emergency Stop button - full width -->
            <div class="flex justify-center">
                <EmergencyStopButton />
            </div>

            <!-- Primary action - Toggle Simulation -->
            <Button 
                variant={isRunning.current ? "default" : "outline"} 
                size="default"
                class="w-full h-12 text-sm font-medium transition-all hover:brightness-110 hover:shadow-sm hover:scale-[1.02]"
                onclick={toggleSimulation}  
                title={isRunning.current ? "Pause Simulation" : "Start Simulation"}
            >
                {#if isRunning.current}
                    <Pause class="h-5 w-5 mr-2" />
                    Stop Tracking
                {:else}
                    <Play class="h-5 w-5 mr-2" />
                    Track
                {/if}
            </Button>

            <!-- Secondary actions in a grid -->
            <div class="grid grid-cols-3 gap-2" style="display:none;">
                <!-- Settings button -->
                <Button 
                    variant="outline" 
                    size="icon" 
                    class="h-10 transition-all hover:brightness-110 hover:shadow-sm hover:scale-105"
                    onclick={handleSettings}
                    title="Settings"
                >
                    <Settings class="h-4 w-4" />
                </Button>

                <!-- Reset button -->
                <Button 
                    variant="outline" 
                    size="icon" 
                    class="h-10 transition-all hover:brightness-110 hover:shadow-sm hover:scale-105"
                    onclick={handleReset}
                    title="Reset"
                >
                    <RotateCcw class="h-4 w-4" />
                </Button>

                <!-- Toggle Visibility button -->
                <Button 
                    variant="outline" 
                    size="icon" 
                    class="h-10 transition-all hover:brightness-110 hover:shadow-sm hover:scale-105"
                    onclick={handleToggleVisibility}
                    title="Toggle Visibility"
                >
                    <Eye class="h-4 w-4" />
                </Button>
            </div>
        </div>
    </div>
{/if}
