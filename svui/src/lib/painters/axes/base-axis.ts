import type { HandleConfig, HandleState, AxisChangeEvent } from './axis-types';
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
    
    // Add hover and selection states
    protected isHovered: boolean = false;
    protected isSelected: boolean = false;
    
    // Add section definitions
    protected readonly sectionRanges = {
        section1: { min: 0, max: 0.25, midValue: 0.125 },
        section2: { min: 0.25, max: 0.5, midValue: 0.375 },
        section3: { min: 0.5, max: 1.0 } // Variable positioning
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
