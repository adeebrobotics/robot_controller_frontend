<script lang="ts">
    import { Button } from '$lib/components/ui/button';
    import { isRunning, connection } from '$lib/stores/system/index.svelte';
    import { start, stop } from '$lib/stores/system/runtime.svelte';
    import { Play, Pause, Settings, RotateCcw, Eye, EyeOff, X } from '@lucide/svelte';
    import EmergencyStopButton from './estop-button.svelte';
    
    // Simple component state
    let isVisible = $state(true);
    
    // Dragging state
    let isDragging = $state(false);
    let dialogPosition = $state({ x: 0, y: 48 }); // Initial position: top-right area
    let containerRef = $state<HTMLDivElement | null>(null);
    let initialPosition = { x: 0, y: 0 };
    let initialMousePosition = { x: 0, y: 0 };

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
    
    // Set initial position to top-right when component mounts
    $effect(() => {
        if (containerRef) {
            const parentRect = containerRef.parentElement?.getBoundingClientRect();
            if (parentRect) {
                // Position dialog 16px from right edge and 48px from top
                dialogPosition = { 
                    x: parentRect.width - 192, // Dialog width is 176px (44*4) + 16px margin
                    y: 48 
                };
            }
        }
    });
    
    // Drag handlers
    function startDrag(e: MouseEvent) {
        // Only start dragging if clicking on the header area, not on buttons
        const target = e.target as HTMLElement;
        if (target.closest('button')) return;
        
        isDragging = true;
        initialPosition = { ...dialogPosition };
        initialMousePosition = { x: e.clientX, y: e.clientY };
        
        // Add listeners for drag move and end
        window.addEventListener('mousemove', handleDrag);
        window.addEventListener('mouseup', endDrag);
        
        // Prevent text selection during drag
        e.preventDefault();
    }
    
    function handleDrag(e: MouseEvent) {
        if (!isDragging) return;
        
        const dx = e.clientX - initialMousePosition.x;
        const dy = e.clientY - initialMousePosition.y;
        
        dialogPosition = {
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

<!-- Dialog-style toolbar overlay - draggable positioning -->
{#if isVisible}
    <div 
        bind:this={containerRef}
        class="absolute w-44 bg-background/95 backdrop-blur-md rounded-xl shadow-2xl border border-border/50 p-4 select-none z-15 {isDragging ? 'cursor-grabbing' : ''}"
        style="left: {dialogPosition.x}px; top: {dialogPosition.y}px;"
        role="dialog"
        aria-label="3D Simulation Controls"
        tabindex="0"
    >
        <!-- Dialog header with title and close button - draggable handle -->
        <div 
            class="flex items-center justify-between mb-3 pb-2 border-b border-border/30 cursor-grab active:cursor-grabbing"
            onmousedown={startDrag}
            role="button"
            tabindex="0"
            aria-label="Drag to move dialog"
        >
            <h3 class="text-sm font-semibold text-foreground pointer-events-none">Controls</h3>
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
