<script lang="ts">
    import { Button } from '$lib/components/ui/button';
    import { isRunning, connection } from '$lib/stores/system/index.svelte';
    import { start, stop } from '$lib/stores/system/runtime.svelte';
    import { Play, Pause, Settings, RotateCcw, Eye, EyeOff } from '@lucide/svelte';
    import EmergencyStopButton from './estop-button.svelte';
    
    // Component state
    let isDragging = $state(false);
    let toolbarPosition = $state({ x: 0, y: 10 }); // Will be set to top-right on mount
    let containerRef: HTMLDivElement;
    let initialPosition = { x: 0, y: 0 };
    let initialMousePosition = { x: 0, y: 0 };

    // Set initial position to top-right when component mounts
    $effect(() => {
        if (containerRef) {
            const parentRect = containerRef.parentElement?.getBoundingClientRect();
            if (parentRect) {
                // Position vertical toolbar 10px from right edge and 10px from top
                toolbarPosition = { 
                    x: parentRect.width - 160, // Toolbar width is 140px + 20px margin
                    y: 10 
                };
            }
        }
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

<!-- Draggable 2xN grid toolbar with control buttons -->
<div 
    bind:this={containerRef}
    class="absolute bg-background/80 backdrop-blur-sm rounded-lg shadow-md p-2 cursor-move"
    style="left: {toolbarPosition.x}px; top: {toolbarPosition.y}px; z-index: 10; width: 140px;"
    onmousedown={startDrag}
    role="toolbar"
    aria-label="3D Simulation Controls"
    tabindex="0"
>
    <!-- 2-column grid layout with auto rows for estop spanning -->
    <div class="grid grid-cols-2 auto-rows-min gap-2">
        <!-- Emergency Stop button - spans both columns -->
        <EmergencyStopButton />

        <!-- Toggle Simulation button -->
        <Button 
            variant={isRunning.current ? "default" : "outline"} 
            size="icon" 
            class="h-12 w-full transition-all hover:brightness-110 hover:shadow-sm hover:scale-105"
            onclick={toggleSimulation}  
            title={isRunning.current ? "Pause Simulation" : "Start Simulation"}
        >
            {#if isRunning.current}
                <Pause class="h-5 w-5" />
            {:else}
                <Play class="h-5 w-5" />
            {/if}
        </Button>

        <!-- Settings button -->
        <Button 
            variant="outline" 
            size="icon" 
            class="h-12 w-full transition-all hover:brightness-110 hover:shadow-sm hover:scale-105"
            onclick={handleSettings}
            title="Settings"
        >
            <Settings class="h-5 w-5" />
        </Button>

        <!-- Reset button -->
        <Button 
            variant="outline" 
            size="icon" 
            class="h-12 w-full transition-all hover:brightness-110 hover:shadow-sm hover:scale-105"
            onclick={handleReset}
            title="Reset"
        >
            <RotateCcw class="h-5 w-5" />
        </Button>

        <!-- Toggle Visibility button -->
        <Button 
            variant="outline" 
            size="icon" 
            class="h-12 w-full transition-all hover:brightness-110 hover:shadow-sm hover:scale-105"
            onclick={handleToggleVisibility}
            title="Toggle Visibility"
        >
            <Eye class="h-5 w-5" />
        </Button>
    </div>
</div> 