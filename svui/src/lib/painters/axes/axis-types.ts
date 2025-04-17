/**
 * Configuration for handle appearance and behavior
 */
export interface HandleConfig {
    radius: number;
    strokeWidth: number;
    color: string;
    relPosition: number; // Default position (-1 to 1) along the axis, with 0 at the center
    animationDuration: number; // Duration of the return animation in milliseconds
}

/**
 * State of the handle
 */
export interface HandleState {
    currentPosition: number; // Current position (-1 to 1) along the axis, with 0 at the center
    isDragging: boolean; // Whether the handle is being dragged
    animating: boolean; // Whether the handle is currently animating back to origin
    animationStartTime: number; // When the animation started
    animationStartPosition: number; // Position when animation started
}

/**
 * Event emitted when an axis value changes
 */
export interface AxisChangeEvent {
    axisName: string;
    value: number;
}
