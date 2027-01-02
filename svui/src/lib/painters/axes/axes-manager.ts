import { BaseAxis } from './base-axis';
import { SegmentedAxis } from './segmented-axis';
import type { AxisChangeEvent } from './axis-types';

/**
 * Manager class to handle multiple axes
 */
export class AxesManager {
    axes: BaseAxis[] = [];
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    activeAxisIndex: number = -1;
    animationFrameId: number | null = null;
    onChange?: (event: AxisChangeEvent) => void;
    private readonly boundHandleMouseDown = this.handleMouseDown.bind(this);
    private readonly boundHandleMouseMove = this.handleMouseMove.bind(this);
    private readonly boundHandleMouseUp = this.handleMouseUp.bind(this);
    
    // Add tracking for hovered and selected axes
    hoveredAxisIndex: number = -1;
    selectedAxisIndex: number = -1;
    
    /**
     * Constructor for AxesManager
     */
    constructor(canvas: HTMLCanvasElement, onChange?: (event: AxisChangeEvent) => void) {
        this.canvas = canvas;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Could not get canvas context');
        this.ctx = ctx;
        this.onChange = onChange;
        
        // Set initial cursor style
        this.canvas.style.cursor = 'default';
    }
    
    /**
     * Initialize event listeners
     */
    initEventListeners(): void {
        this.canvas.addEventListener('mousedown', this.boundHandleMouseDown);
        this.canvas.addEventListener('touchstart', this.boundHandleMouseDown);
        
        document.addEventListener('mousemove', this.boundHandleMouseMove);
        document.addEventListener('touchmove', this.boundHandleMouseMove, { passive: false });
        
        document.addEventListener('mouseup', this.boundHandleMouseUp);
        document.addEventListener('touchend', this.boundHandleMouseUp);
    }
    
    /**
     * Add an axis to the manager
     */
    addAxis(axis: BaseAxis): void {
        this.axes.push(axis);
    }
    
    /**
     * Get canvas coordinates from mouse/touch event
     */
    getCanvasCoordinates(event: MouseEvent | TouchEvent, preventDefault = false): [number, number] {
        const rect = this.canvas.getBoundingClientRect();
        let clientX: number, clientY: number;
        
        if (event instanceof MouseEvent) {
            clientX = event.clientX;
            clientY = event.clientY;
        } else {
            if (preventDefault) event.preventDefault();
            clientX = event.touches[0].clientX;
            clientY = event.touches[0].clientY;
        }
        
        return [
            clientX - rect.left,
            clientY - rect.top
        ];
    }
    
    /**
     * Handle mouse down event
     */
    handleMouseDown(event: MouseEvent | TouchEvent): void {
        const coords = this.getCanvasCoordinates(event, event instanceof TouchEvent);
        
        // First check for marker clicks (priority over axis/handle interaction)
        for (let i = 0; i < this.axes.length; i++) {
            if (this.axes[i].handleClick && this.axes[i].handleClick(coords)) {
                // Marker click was handled, no need to process further
                this.draw();
                return;
            }
        }
        
        // Reset selection state for all axes if clicking empty space
        let clickedAxis = false;
        let needsRedraw = false;
        
        for (let i = 0; i < this.axes.length; i++) {
            if (this.axes[i].isPointOnAxis(coords)) {
                clickedAxis = true;
                
                // Stop any ongoing animation for this axis to make interaction more responsive
                const axis = this.axes[i];
                if (axis instanceof SegmentedAxis && axis.handleState.animating) {
                    axis.handleState.animating = false;
                    needsRedraw = true;
                }
                
                // If clicking the same axis, toggle selection
                if (this.selectedAxisIndex === i) {
                    axis.setSelected(false);
                    this.selectedAxisIndex = -1;
                } else {
                    // Clear previous selection and stop any animation
                    if (this.selectedAxisIndex !== -1) {
                        const previousAxis = this.axes[this.selectedAxisIndex];
                        previousAxis.setSelected(false);
                        // Stop animation for previously selected axis
                        if (previousAxis instanceof SegmentedAxis && previousAxis.handleState.animating) {
                            previousAxis.handleState.animating = false;
                            needsRedraw = true;
                        }
                    }
                    
                    // Set new selection
                    this.selectedAxisIndex = i;
                    this.activeAxisIndex = i;
                    axis.setSelected(true);
                    if (axis instanceof SegmentedAxis) {
                        axis.startDragging();
                        axis.updateHandleFromPoint(coords);
                    }
                }
                break;
            }
        }
        
        // If clicked empty space, clear selection
        if (!clickedAxis && this.selectedAxisIndex !== -1) {
            this.axes[this.selectedAxisIndex].setSelected(false);
            this.selectedAxisIndex = -1;
        }
        
        // Always redraw to ensure immediate visual feedback
        this.draw();
    }
    
    /**
     * Handle mouse move event
     */
    handleMouseMove(event: MouseEvent | TouchEvent): void {
        const activeAxis = this.activeAxisIndex === -1 ? null : this.axes[this.activeAxisIndex];
        const isTouchDragging = event instanceof TouchEvent
            && activeAxis instanceof SegmentedAxis
            && activeAxis.handleState.isDragging;
        if (event instanceof TouchEvent && !isTouchDragging) return;
        if (isTouchDragging) event.preventDefault();
        const coords = this.getCanvasCoordinates(event);
        
        // If an axis is being dragged, update its position
        if (activeAxis instanceof SegmentedAxis && activeAxis.handleState.isDragging) {
            activeAxis.updateHandleFromPoint(coords);
            this.draw();
            return;
        }
        
        // Reset hover state for all axes
        for (let i = 0; i < this.axes.length; i++) {
            if (i !== this.selectedAxisIndex) { // Don't reset hover for selected axis
                this.axes[i].setHoverState(false);
            }
        }
        
        // Check for hover
        let hovering = false;
        this.hoveredAxisIndex = -1;
        
        for (let i = 0; i < this.axes.length; i++) {
            if (this.axes[i].isPointOnAxis(coords)) {
                this.hoveredAxisIndex = i;
                this.axes[i].setHoverState(true);
                this.canvas.style.cursor = 'pointer';
                hovering = true;
                break;
            }
        }
        
        if (!hovering) {
            this.canvas.style.cursor = 'default';
        }
        
        // Redraw to reflect hover state changes
        this.draw();
    }
    
    /**
     * Handle mouse up event
     */
    handleMouseUp(): void {
        if (this.activeAxisIndex !== -1) {
            const activeAxis = this.axes[this.activeAxisIndex];
            if (activeAxis instanceof SegmentedAxis) activeAxis.stopDragging();
            this.activeAxisIndex = -1;
            
            // Start animation loop if not already running
            if (this.animationFrameId === null) {
                this.startAnimationLoop();
            }
        }
    }
    
    /**
     * Start animation loop for elastic movement
     */
    startAnimationLoop(): void {
        this.animate(performance.now());
    }
    
    /**
     * Animation frame callback
     */
    animate(timestamp: number): void {
        let animating = false;
        
        // Update all axes animations
        for (const axis of this.axes) {
            if (axis instanceof SegmentedAxis && axis.handleState.animating) {
                axis.updateAnimation(timestamp);
                animating = true;
            }
        }
        
        // Redraw
        this.draw();
        
        // Continue animation loop if any axis is still animating
        if (animating) {
            this.animationFrameId = requestAnimationFrame(this.animate.bind(this));
        } else {
            this.animationFrameId = null;
        }
    }
    
    /**
     * Stop animation loop
     */
    stopAnimationLoop(): void {
        if (this.animationFrameId !== null) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    }
    
    /**
     * Draw all axes
     */
    draw(): void {
        if (!this.ctx) return;
        
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw each axis
        for (const axis of this.axes) {
            axis.draw(this.ctx);
        }
    }
    
    /**
     * Initialize the manager
     */
    initialize(): void {
        this.initEventListeners();
        this.draw();
    }
    
    /**
     * Clean up resources
     */
    dispose(): void {
        this.stopAnimationLoop();
        
        // Remove event listeners
        this.canvas.removeEventListener('mousedown', this.boundHandleMouseDown);
        this.canvas.removeEventListener('touchstart', this.boundHandleMouseDown);
        
        document.removeEventListener('mousemove', this.boundHandleMouseMove);
        document.removeEventListener('touchmove', this.boundHandleMouseMove);
        
        document.removeEventListener('mouseup', this.boundHandleMouseUp);
        document.removeEventListener('touchend', this.boundHandleMouseUp);
    }
}
