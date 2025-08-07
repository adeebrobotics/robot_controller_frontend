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

/**
 * Information about a step marker
 */
export interface StepMarker {
    id: string;
    position: [number, number];
    value: number; // The step value this marker represents
    isClicked: boolean;
    section: 'positive' | 'negative';
    stepLevel: number; // 1, 2, or 3 for different step sizes
}

/**
 * Event emitted when a step marker is clicked
 */
export interface MarkerClickEvent {
    axisName: string;
    markerId: string;
    stepValue: number;
    direction: 'positive' | 'negative';
    stepLevel: number;
}
