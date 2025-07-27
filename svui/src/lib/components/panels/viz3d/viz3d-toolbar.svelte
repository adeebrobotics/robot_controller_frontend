<script lang="ts">
    import { Button } from '$lib/components/ui/button';
    import { isRunning, connection, isSimulationMode } from '$lib/stores/system/index.svelte';
    import { start, stop } from '$lib/stores/system/runtime.svelte';
    import { motionService } from '$lib/services/motion.service';
    import { roboVizStore } from '$lib/stores/roboViz/index.svelte';
    import { Square, Play, Pause } from '@lucide/svelte';
    
    // selectedGroupIndex is now imported directly from the store
    
    // Component state
    let isDragging = $state(false);
    let toolbarPosition = $state({ x: 10, y: 10 });
    let initialPosition = { x: 0, y: 0 };
    let initialMousePosition = { x: 0, y: 0 };
    
    // Get the selected group index from roboVizStore
    let selectedGroupIndex = $state(0);
    
    // Update selectedGroupIndex when the store value changes
    $effect(() => {
        selectedGroupIndex = roboVizStore.selectedGroupIndex();
    });

    // Handle toggle simulation
    function toggleSimulation() {
        console.log('toggleSimulation called');
        if (isRunning.current) {
            stop();
        } else {
            start();
        }
    }
    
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
    
    // Drag handlers
    function startDrag(e: MouseEvent) {
        isDragging = true;
        initialPosition = { ...toolbarPosition };
        initialMousePosition = { x: e.clientX, y: e.clientY };
        
        // Add listeners for drag move and end
        window.addEventListener('mousemove', handleDrag);
        window.addEventListener('mouseup', endDrag);
    }
    
    function handleDrag(e: MouseEvent) {
        if (!isDragging) return;
        
        const dx = e.clientX - initialMousePosition.x;
        const dy = e.clientY - initialMousePosition.y;
        
        toolbarPosition = {
            x: initialPosition.x + dx,
            y: initialPosition.y + dy
        };
    }
    
    function endDrag() {
        isDragging = false;
        window.removeEventListener('mousemove', handleDrag);
        window.removeEventListener('mouseup', endDrag);
    }
</script>

<div 
    class="absolute bg-background/80 backdrop-blur-sm rounded-lg shadow-md p-2 flex gap-2 cursor-move"
    style="left: {toolbarPosition.x}px; top: {toolbarPosition.y}px; z-index: 10;"
    onmousedown={startDrag}
    role="toolbar"
    aria-label="3D Simulation Controls"
    tabindex="0"
>
    <!-- Quick Stop button -->
    <Button 
        variant="destructive" 
        size="icon" 
        class="h-12 w-12 transition-all hover:brightness-110 hover:shadow-sm hover:scale-105"
        onclick={quickStop}
        title="Emergency Stop"
    >
        <Square class="h-6 w-6" />
    </Button>
    
    <!-- Toggle Simulation button -->
    <!-- <Button 
        variant={isRunning.current ? "default" : "outline"} 
        size="icon" 
        class="h-12 w-12 transition-all hover:brightness-110 hover:shadow-sm hover:scale-105"
        onclick={toggleSimulation}
        title={isRunning.current ? "Pause Simulation" : "Start Simulation"}
    >
        {#if isRunning.current}
            <Pause class="h-6 w-6" />
        {:else}
            <Play class="h-6 w-6" />
        {/if}
    </Button> -->
</div> 