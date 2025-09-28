import type { AxisChangeEvent, MarkerClickEvent } from './axis-types';

/**
 * Simple base class for basic axis types - just draws arrows and handles clicks
 */
export abstract class BaseAxis {
    name: string;
    label: string;
    color: string;
    length: number = 0;
    onChange?: (event: AxisChangeEvent) => void;
    onMarkerClick?: (event: MarkerClickEvent) => void;
    
    // Hover and selection states
    protected isHovered: boolean = false;
    protected isSelected: boolean = false;
    
    /**
     * Constructor for the simple base axis
     */
    constructor(
        name: string,
        label: string,
        color: string,
        onChange?: (event: AxisChangeEvent) => void,
        onMarkerClick?: (event: MarkerClickEvent) => void
    ) {
        this.name = name;
        this.label = label;
        this.color = color;
        this.onChange = onChange;
        this.onMarkerClick = onMarkerClick;
    }
    
    /**
     * Check if a point is on the axis
     */
    abstract isPointOnAxis(point: [number, number]): boolean;
    
    /**
     * Draw the axis with arrows
     */
    abstract draw(ctx: CanvasRenderingContext2D): void;
    
    /**
     * Draw axis label
     */
    abstract drawLabel(ctx: CanvasRenderingContext2D): void;
    
    /**
     * Handle click on the axis (simple arrow tip clicks)
     */
    abstract handleClick(point: [number, number]): boolean;
    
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
}
