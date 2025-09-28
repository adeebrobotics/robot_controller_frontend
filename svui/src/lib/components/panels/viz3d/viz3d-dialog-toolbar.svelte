<script lang="ts">
    import { Button } from '$lib/components/ui/button';
    import { Badge } from '$lib/components/ui/badge';
    import { isRunning, connection, isSimulationMode } from '$lib/stores/system/index.svelte';
    import { start, stop } from '$lib/stores/system/runtime.svelte';
    import { Play, Pause, Settings, RotateCcw, Eye, EyeOff, X, Wifi, WifiOff, AlertTriangle } from '@lucide/svelte';
    import EmergencyStopButton from './estop-button.svelte';
    
    // Simple component state
    let isVisible = $state(true);
    
    // Dragging state
    let isDragging = $state(false);
    let dialogPosition = $state({ x: 0, y: 48 }); // Initial position: top-right area
    let containerRef = $state<HTMLDivElement | null>(null);
    let initialPosition = { x: 0, y: 0 };
    let initialMousePosition = { x: 0, y: 0 };

    // Connection status management
    function isConnected(): boolean {
        return connection.isConnected();
    }
    
    function isOfflineMode(): boolean {
        return !connection.isConnected() && !isSimulationMode();
    }
    
    function isSimMode(): boolean {
        return isSimulationMode();
    }
    
    function getConnectionStatus(): { text: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' } {
        if (isSimMode()) {
            return { text: 'Simulation', variant: 'secondary' };
        } else if (isConnected()) {
            return { text: 'Connected', variant: 'default' };
        } else {
            return { text: 'Offline', variant: 'destructive' };
        }
    }
    
    
    // Control state management
    function isControlDisabled(): boolean {
        return isOfflineMode();
    }
    
    function getControlTooltip(): string {
        if (isOfflineMode()) {
            return 'Connect to server to enable controls';
        } else if (isSimMode()) {
            return 'Simulation mode - controls are simulated';
        } else {
            return 'Connected to server - controls are active';
        }
    }

    // Handle toggle simulation
    function toggleSimulation() {
        if (isControlDisabled()) {
            return;
        }
        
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
            <div class="flex flex-col items-start pointer-events-none">
                <h3 class="text-sm font-semibold text-foreground">Controls</h3>
                <!-- TODO: we probably wont need this, but keep it commented for ref for now -->
                
                <!-- <div class="flex items-center gap-1 mt-1">
                    {#if isSimMode()}
                        <Settings class="h-3 w-3" />
                    {:else if isConnected()}
                        <Wifi class="h-3 w-3" />
                    {:else}
                        <WifiOff class="h-3 w-3" />
                    {/if}<Badge variant={getConnectionStatus().variant} class="text-xs px-1.5 py-0.5">
                        {getConnectionStatus().text}
                    </Badge>
                </div> -->
            </div>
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

        <!-- Offline warning message -->
        {#if isOfflineMode()}
            <div class="mb-3 p-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                <div class="flex items-start gap-2">
                    <AlertTriangle class="h-4 w-4 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
                    <div class="text-xs text-yellow-800 dark:text-yellow-200">
                        <p class="font-medium">Not connected</p>
                    </div>
                </div>
            </div>
        {/if}

        <!-- Control buttons in a more spacious layout -->
        <div class="space-y-3">
            <!-- Emergency Stop button - full width -->
            <div class="flex justify-center">
                <EmergencyStopButton disabled={isControlDisabled()} />
            </div>

            <!-- Primary action - Toggle Simulation -->
            <Button 
                variant={isRunning.current ? "default" : "outline"} 
                size="default"
                class="w-full h-12 text-sm font-medium transition-all hover:brightness-110 hover:shadow-sm hover:scale-[1.02] {isControlDisabled() ? 'opacity-50 cursor-not-allowed' : ''}"
                onclick={toggleSimulation}  
                disabled={isControlDisabled()}
                title={getControlTooltip()}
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
