import type { HandleConfig, HandleState, AxisChangeEvent, StepMarker, MarkerClickEvent } from './axis-types';
import { AnimationUtils } from '../utils/animation-utils';
import { DrawingUtils } from '../utils/drawing-utils';

/**
 * Abstract base class for all axis types
 */
export abstract class BaseAxis {
    name: string;
    label: string;
    color: string;
    handleConfig: HandleConfig;
    handleState: HandleState;
    length: number = 0;
    onChange?: (event: AxisChangeEvent) => void;
    onMarkerClick?: (event: MarkerClickEvent) => void;
    
    // Step markers for clickable interaction
    protected stepMarkers: StepMarker[] = [];
    protected markerRadius: number = 6;
    
    // Add hover and selection states
    protected isHovered: boolean = false;
    protected isSelected: boolean = false;
    
    // Add section definitions
    protected readonly sectionRanges = {
        section1: { min: 0, max: 0.5, midValue: 0.25 },
        section2: { min: 0.5, max: 0.75, midValue: 0.625 },
        section3: { min: 0.75, max: 1.0 } // Variable positioning
    };
    
    /**
     * Constructor for the base axis
     */
    constructor(
        name: string,
        label: string,
        color: string,
        handleConfig: HandleConfig,
        onChange?: (event: AxisChangeEvent) => void
    ) {
        this.name = name;
        this.label = label;
        this.color = color;
        this.handleConfig = handleConfig;
        this.onChange = onChange;
        
        // Initialize handle state
        this.handleState = {
            currentPosition: handleConfig.relPosition,
            isDragging: false,
            animating: false,
            animationStartTime: 0,
            animationStartPosition: 0
        };
    }
    
    /**
     * Get current handle position as [x, y] coordinates
     */
    abstract getHandlePosition(): [number, number];
    
    /**
     * Check if a point is near the handle
     */
    isPointNearHandle(point: [number, number]): boolean {
        const handlePos = this.getHandlePosition();
        const distance = Math.sqrt(
            Math.pow(point[0] - handlePos[0], 2) + 
            Math.pow(point[1] - handlePos[1], 2)
        );
        return distance <= this.handleConfig.radius * 1.5; // Use slightly larger hit area
    }
    
    /**
     * Check if a point is on the axis
     */
    abstract isPointOnAxis(point: [number, number]): boolean;
    
    /**
     * Update handle position based on mouse/touch position
     */
    abstract updateHandleFromPoint(point: [number, number]): void;
    
    /**
     * Start dragging the handle
     */
    startDragging(): void {
        this.handleState.isDragging = true;
    }
    
    /**
     * Stop dragging and animate the handle back to origin
     */
    stopDragging(): void {
        this.handleState.isDragging = false;
        
        // Start animation to return to origin
        this.handleState.animating = true;
        this.handleState.animationStartTime = performance.now();
        this.handleState.animationStartPosition = this.handleState.currentPosition;
    }
    
    /**
     * Update animation to smoothly return handle to origin
     */
    updateAnimation(timestamp: number): void {
        // Only update if we're animating and not dragging
        if (!this.handleState.animating || this.handleState.isDragging) return;
        
        // Calculate animation progress
        const elapsed = timestamp - this.handleState.animationStartTime;
        const duration = this.handleConfig.animationDuration || 300; // Default 300ms if not specified
        const progress = Math.min(elapsed / duration, 1);
        
        // Calculate new position with easing
        const startPos = this.handleState.animationStartPosition;
        const endPos = this.handleConfig.relPosition; // Target is the origin
        this.handleState.currentPosition = AnimationUtils.calculateAnimationPosition(
            startPos, endPos, progress
        );
        
        // Check if animation is complete
        if (progress >= 1) {
            this.handleState.animating = false;
            this.handleState.currentPosition = endPos; // Ensure we end exactly at the target
        }
        
        // Emit change event
        if (this.onChange) {
            this.onChange({
                axisName: this.name,
                value: this.handleState.currentPosition
            });
        }
    }
    
    /**
     * Draw the axis and handle
     */
    abstract draw(ctx: CanvasRenderingContext2D): void;
    
    /**
     * Draw handle at its current position
     */
    drawHandle(ctx: CanvasRenderingContext2D): void {
        // Only draw if hovered or selected
        if (!this.isHovered && !this.isSelected) return;
        
        const handlePos = this.getHandlePosition();
        DrawingUtils.drawHandle(
            ctx, 
            handlePos, 
            this.handleConfig.radius, 
            this.color, 
            this.handleState.isDragging || this.isSelected
        );
    }
    
    /**
     * Draw axis label
     */
    abstract drawLabel(ctx: CanvasRenderingContext2D): void;
    
    /**
     * Initialize step markers for the axis (implemented by subclasses that support marker mode)
     */
    protected initializeStepMarkers(): void {
        // Default implementation - can be overridden by subclasses
        this.stepMarkers = [];
    }
    
    /**
     * Draw step markers
     */
    protected drawStepMarkers(ctx: CanvasRenderingContext2D): void {
        this.stepMarkers.forEach(marker => {
            DrawingUtils.drawStepMarker(
                ctx,
                marker.position,
                this.markerRadius,
                this.color,
                marker.isClicked
            );
        });
    }
    
    /**
     * Check if a point is within a marker's clickable area
     */
    isPointInMarker(point: [number, number], marker: StepMarker): boolean {
        const dx = point[0] - marker.position[0];
        const dy = point[1] - marker.position[1];
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance <= this.markerRadius + 2; // Add small buffer for easier clicking
    }
    
    /**
     * Handle click on the axis (check for marker clicks)
     */
    handleClick(point: [number, number]): boolean {
        for (const marker of this.stepMarkers) {
            if (this.isPointInMarker(point, marker)) {
                // Toggle marker clicked state
                marker.isClicked = true;
                
                // Reset all other markers
                this.stepMarkers.forEach(m => {
                    if (m !== marker) {
                        m.isClicked = false;
                    }
                });
                
                // Emit marker click event
                if (this.onMarkerClick) {
                    this.onMarkerClick({
                        axisName: this.name,
                        markerId: marker.id,
                        stepValue: marker.value,
                        direction: marker.section,
                        stepLevel: marker.stepLevel
                    });
                }
                
                // Reset clicked state after a short delay to provide visual feedback
                setTimeout(() => {
                    marker.isClicked = false;
                }, 200);
                
                return true; // Click was handled
            }
        }
        return false; // Click was not on any marker
    };
    
    /**
     * Get the current value (-1 to 1)
     */
    getValue(): number {
        return this.handleState.currentPosition;
    }
    
    /**
     * Set the current value (-1 to 1)
     */
    setValue(value: number): void {
        // Clamp value to valid range
        const clampedValue = Math.max(-1, Math.min(1, value));
        
        // Update position
        this.handleState.currentPosition = clampedValue;
        
        // Emit change event
        if (this.onChange) {
            this.onChange({
                axisName: this.name,
                value: clampedValue
            });
        }
    }
    
    /**
     * Set hover state for the axis
     */
    setHoverState(isHovered: boolean): void {
        this.isHovered = isHovered;
    }
    
    /**
     * Set selection state for the axis
     */
    setSelected(isSelected: boolean): void {
        this.isSelected = isSelected;
    }
    
    /**
     * Determine section based on relative position
     * @returns Section number (1, 2, or 3)
     */
    protected getSection(relPosition: number): number {
        const absPosition = Math.abs(relPosition);
        if (absPosition < this.sectionRanges.section1.max) return 1;
        if (absPosition < this.sectionRanges.section2.max) return 2;
        return 3;
    }
    
    /**
     * Get quantized position based on section
     */
    protected getQuantizedPosition(relPosition: number): number {
        const sign = Math.sign(relPosition);
        const absPosition = Math.abs(relPosition);
        const section = this.getSection(relPosition);
        
        switch (section) {
            case 1:
                return sign * this.sectionRanges.section1.midValue;
            case 2:
                return sign * this.sectionRanges.section2.midValue;
            case 3:
                // Scale within section 3
                const sectionStart = this.sectionRanges.section2.max;
                const sectionRange = 1.0 - sectionStart;
                const relWithinSection = (absPosition - sectionStart) / sectionRange;
                return sign * (sectionStart + relWithinSection * sectionRange);
            default:
                return 0;
        }
    }
    
    /**
     * Draw section markers on the axis
     * To be implemented by subclasses
     */
    abstract drawSectionMarkers(ctx: CanvasRenderingContext2D): void;
}
