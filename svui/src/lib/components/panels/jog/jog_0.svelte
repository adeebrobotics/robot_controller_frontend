<script lang="ts">
    import { Badge } from "$lib/components/ui/badge/index.js";
    import { onMount } from "svelte";
    import { drawArrow, drawAxis, isPointInCircle, calculatePositionFromMouse, type AxisHandleState } from '$lib/painters/joystick';
    
    // Canvas dimensions
    let canvasWidth = 500;
    let canvasHeight = 500;
    
    // Canvas element reference
    let canvas: HTMLCanvasElement;
    let ctx: CanvasRenderingContext2D;
    
    // Axis properties
    const axisLength = 200;
    const handleRadius = 7;
    
    // Center point
    let centerX = canvasWidth / 2;
    let centerY = canvasHeight / 2;
    
    // Track handle states
    let handleStates: AxisHandleState[] = [
        { axis: 'x', position: 0.2, isDragging: false },
        { axis: 'y', position: 0.2, isDragging: false },
        { axis: 'z', position: 0.2, isDragging: false }
    ];
    
    // Store handle positions for hit testing
    let handlePositions: Record<string, [number, number]> = {};
    
    // Draw the joystick with all axes and handles
    function drawJoystick() {
        if (!ctx) return;
        
        // Clear the canvas
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);
        
        // Draw each axis with its handle
        handleStates.forEach(state => {
            const result = drawAxis(
                ctx, 
                [centerX, centerY], 
                axisLength, 
                state.axis, 
                state.position
            );
            
            // Store handle position for hit testing
            handlePositions[state.axis] = result.handlePosition;
        });
    }
    
    // Handle mouse down event
    function handleMouseDown(event: MouseEvent) {
        const rect = canvas.getBoundingClientRect();
        const mouseX = event.clientX - rect.left;
        const mouseY = event.clientY - rect.top;
        
        // Check if any handle was clicked
        handleStates.forEach(state => {
            const [handleX, handleY] = handlePositions[state.axis];
            console.log(`Handle position for ${state.axis}: (${handleX}, ${handleY})`);
            console.log(`Mouse position: (${mouseX}, ${mouseY})`);
            if (isPointInCircle(mouseX, mouseY, handleX, handleY, handleRadius)) {
                state.isDragging = true;
            }
        });
    }
    
    // Handle mouse move event
    function handleMouseMove(event: MouseEvent) {
        const rect = canvas.getBoundingClientRect();
        const mouseX = event.clientX - rect.left;
        const mouseY = event.clientY - rect.top;
        
        // Update position of any dragging handle
        let needsRedraw = false;
        
        handleStates.forEach(state => {
            if (state.isDragging) {
                // Get the angle for this axis
                const angle = state.axis === 'x' ? 155 : state.axis === 'y' ? 25 : -90;
                
                // Calculate new position based on mouse position
                state.position = calculatePositionFromMouse(
                    [centerX, centerY], 
                    angle, 
                    axisLength, 
                    mouseX, 
                    mouseY
                );
                
                needsRedraw = true;
                
                // Emit position change event or update a store
                console.log(`Axis ${state.axis} position: ${state.position}`);
            }
        });
        
        if (needsRedraw) {
            drawJoystick();
        }
    }
    
    // Handle mouse up event
    function handleMouseUp() {
        // Stop dragging all handles
        handleStates.forEach(state => {
            state.isDragging = false;
        });
    }
    
    // Initialize the canvas and draw the initial state
    function initCanvas() {
        if (!canvas) return;
        
        ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        // Update center point
        centerX = canvasWidth / 2;
        centerY = canvasHeight / 2;
        
        // Draw the joystick
        drawJoystick();
    }
    
    onMount(() => {
        // Initialize canvas
        initCanvas();
        
        // Add event listeners for mouse interactions
        canvas.addEventListener('mousedown', handleMouseDown);
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        
        // Handle window resize
        const resizeObserver = new ResizeObserver(() => {
            // Update canvas size based on container
            const container = canvas.parentElement;
            if (container) {
                canvasWidth = container.clientWidth - 40; // Adjust for padding
                canvasHeight = container.clientHeight - 40;
                canvas.width = canvasWidth;
                canvas.height = canvasHeight;
                initCanvas();
            }
        });
        
        if (canvas.parentElement) {
            // resizeObserver.observe(canvas.parentElement);
        }
        
        return () => {
            // Clean up event listeners
            canvas.removeEventListener('mousedown', handleMouseDown);
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
            resizeObserver.disconnect();
        };
    });
</script>

<div class="bg-muted/50 relative flex w-full h-full flex-col rounded-xl p-4">
    <Badge variant="outline" class="absolute right-3 top-3">Jog Control</Badge>
    
    <div class="flex-1 flex items-center justify-center">
        <canvas
            bind:this={canvas}
            width={canvasWidth}
            height={canvasHeight}
            class="border border-muted-foreground/20 rounded-lg"
        ></canvas>
    </div>
</div>
