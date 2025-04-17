import { BaseAxis } from './base-axis';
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
        this.canvas.style.cursor = 'grab';
    }
    
    /**
     * Initialize event listeners
     */
    initEventListeners(): void {
        this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
        this.canvas.addEventListener('touchstart', this.handleMouseDown.bind(this));
        
        document.addEventListener('mousemove', this.handleMouseMove.bind(this));
        document.addEventListener('touchmove', this.handleMouseMove.bind(this), { passive: false });
        
        document.addEventListener('mouseup', this.handleMouseUp.bind(this));
        document.addEventListener('touchend', this.handleMouseUp.bind(this));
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
    getCanvasCoordinates(event: MouseEvent | TouchEvent): [number, number] {
        const rect = this.canvas.getBoundingClientRect();
        let clientX: number, clientY: number;
        
        if (event instanceof MouseEvent) {
            clientX = event.clientX;
            clientY = event.clientY;
        } else {
            // Prevent default for touch events to avoid scrolling
            event.preventDefault();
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
        const coords = this.getCanvasCoordinates(event);
        
        // Check if any handle is being clicked
        for (let i = 0; i < this.axes.length; i++) {
            if (this.axes[i].isPointNearHandle(coords)) {
                this.activeAxisIndex = i;
                this.axes[i].startDragging();
                this.canvas.style.cursor = 'grabbing';
                return;
            }
        }
    }
    
    /**
     * Handle mouse move event
     */
    handleMouseMove(event: MouseEvent | TouchEvent): void {
        if (this.activeAxisIndex === -1) {
            // No active axis, check for hover effects
            const coords = this.getCanvasCoordinates(event);
            let hovering = false;
            
            for (const axis of this.axes) {
                if (axis.isPointNearHandle(coords)) {
                    this.canvas.style.cursor = 'grab';
                    hovering = true;
                    break;
                }
            }
            
            if (!hovering) {
                this.canvas.style.cursor = 'default';
            }
            
            return;
        }
        
        // Update active axis handle position
        const coords = this.getCanvasCoordinates(event);
        this.axes[this.activeAxisIndex].updateHandleFromPoint(coords);
        
        // Redraw
        this.draw();
    }
    
    /**
     * Handle mouse up event
     */
    handleMouseUp(): void {
        if (this.activeAxisIndex !== -1) {
            this.axes[this.activeAxisIndex].stopDragging();
            this.canvas.style.cursor = 'grab';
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
            if (axis.handleState.animating) {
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
     * Clean up event listeners and animation
     */
    destroy(): void {
        this.canvas.removeEventListener('mousedown', this.handleMouseDown.bind(this));
        this.canvas.removeEventListener('touchstart', this.handleMouseDown.bind(this));
        
        document.removeEventListener('mousemove', this.handleMouseMove.bind(this));
        document.removeEventListener('touchmove', this.handleMouseMove.bind(this));
        
        document.removeEventListener('mouseup', this.handleMouseUp.bind(this));
        document.removeEventListener('touchend', this.handleMouseUp.bind(this));
        
        this.stopAnimationLoop();
    }
}
