<script lang="ts">
    import { Button } from '$lib/components/ui/button';
    import { serverStore, isSimulation } from '$lib/stores/server';
    import { robotStore } from '$lib/stores/sim3d';
    import { motionService } from '$lib/services/motion.service';
    import { Square, Play, Pause } from '@lucide/svelte';
    
    // Props
    const {
        selectedGroupIndex = 0
    } = $props();
    
    // Component state
    let isDragging = $state(false);
    let toolbarPosition = $state({ x: 10, y: 10 });
    let initialPosition = { x: 0, y: 0 };
    let initialMousePosition = { x: 0, y: 0 };
    
    // State from the store
    let isRunning = $derived($serverStore.is3DSimRunning); 

    // Handle toggle simulation
    function toggleSimulation() {
        serverStore.update(state => ({
            ...state,
            is3DSimRunning: !state.is3DSimRunning
        }));
    }
    
    // Handle quick stop
    async function quickStop() {
        if ($isSimulation) {
            // In simulation mode, just pause
            serverStore.update(state => ({
                ...state,
                is3DSimRunning: false
            }));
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
    on:mousedown={startDrag}
>
    <!-- Quick Stop button -->
    <Button 
        variant="destructive" 
        size="icon" 
        class="aspect-square h-8"
        on:click={quickStop}
        title="Emergency Stop"
    >
        <Square class="h-4 w-4" />
    </Button>
    
    <!-- Toggle Simulation button -->
    <Button 
        variant={isRunning ? "default" : "outline"} 
        size="icon" 
        class="h-8 aspect-square"
        on:click={toggleSimulation}
        title={isRunning ? "Pause Simulation" : "Start Simulation"}
    >
        {#if isRunning}
            <Pause class="h-4 w-4" />
        {:else}
            <Play class="h-4 w-4" />
        {/if}
    </Button>
</div> 