import { BaseAxis } from './base-axis';
import type { HandleConfig, AxisChangeEvent } from './axis-types';
import { type LinearAxisParams } from './axis-params';
import { VectorUtils } from '../utils/vector-utils';
import { DrawingUtils } from '../utils/drawing-utils';

/**
 * Implementation of a linear axis
 */
export class LinearAxis extends BaseAxis {
    params: LinearAxisParams;
    offsetPercentage: number = 0.1; // 10% offset from the origin
    
    /**
     * Constructor for LinearAxis
     */
    constructor(
        name: string,
        label: string,
        color: string,
        params: LinearAxisParams,
        handleConfig: HandleConfig,
        onChange?: (event: AxisChangeEvent) => void
    ) {
        super(name, label, color, handleConfig, onChange);
        this.params = params;
        
        // Calculate length of the axis
        this.length = VectorUtils.distance(params.start, params.end);
    }
    
    /**
     * Get current handle position as [x, y] coordinates
     */
    getHandlePosition(): [number, number] {
        const { start, end } = this.params;
        const midPoint: [number, number] = [
            (start[0] + end[0]) / 2,
            (start[1] + end[1]) / 2
        ];
        
        // If the handle is at rest (position = 0), place it at the middle of the axis
        if (this.handleState.currentPosition === 0) {
            return midPoint;
        }
        
        // Otherwise, calculate position along the axis based on current value
        if (this.handleState.currentPosition > 0) {
            // Positive side (from midpoint to end)
            const t = this.handleState.currentPosition * 0.5; // Scale to 0...0.5 range
            return VectorUtils.pointAtPosition(midPoint, end, t);
        } else {
            // Negative side (from start to midpoint)
            const t = -this.handleState.currentPosition * 0.5; // Scale to 0...0.5 range
            return VectorUtils.pointAtPosition(start, midPoint, 1 - t);
        }
    }
    
    /**
     * Check if a point is on the axis
     */
    isPointOnAxis(point: [number, number]): boolean {
        const { start, end } = this.params;
        
        // Calculate the distance from the point to the line
        const lineLength = VectorUtils.distance(start, end);
        
        // Calculate vectors
        const lineVector = [
            end[0] - start[0],
            end[1] - start[1]
        ];
        const pointVector = [
            point[0] - start[0],
            point[1] - start[1]
        ];
        
        // Calculate cross product magnitude
        const crossProduct = Math.abs(lineVector[0] * pointVector[1] - lineVector[1] * pointVector[0]);
        
        // Distance from point to line
        const distance = crossProduct / lineLength;
        
        // Check if the point is close enough to the line
        const hitThreshold = 10; // pixels
        if (distance > hitThreshold) {
            return false;
        }
        
        // Check if the point is within the line segment (with a small margin)
        const dotProduct = lineVector[0] * pointVector[0] + lineVector[1] * pointVector[1];
        const squaredLength = lineVector[0] * lineVector[0] + lineVector[1] * lineVector[1];
        
        const t = Math.max(0, Math.min(1, dotProduct / squaredLength));
        const projection = [
            start[0] + t * lineVector[0],
            start[1] + t * lineVector[1]
        ];
        
        // Check if the projection is on the line segment
        return t >= 0 && t <= 1;
    }
    
    /**
     * Update handle position based on mouse/touch position
     */
    updateHandleFromPoint(point: [number, number]): void {
        const { start, end } = this.params;
        
        // Project the point onto the axis line to get the position value
        const newPosition = VectorUtils.projectPointOnLine(start, end, point);
        
        // Update the position value
        const oldPosition = this.handleState.currentPosition;
        this.handleState.currentPosition = newPosition;
        
        if (this.handleState.isDragging && oldPosition !== newPosition && this.onChange) {
            this.onChange({
                axisName: this.name,
                value: newPosition
            });
        }
    }
    
    /**
     * Draw the axis and handle
     */
    draw(ctx: CanvasRenderingContext2D): void {
        if (!ctx) return;
        
        const { start, end } = this.params;
        
        // Calculate direction vector for the axis
        const direction: [number, number] = [
            end[0] - start[0],
            end[1] - start[1]
        ];
        
        // Calculate the offset (10% of axis length)
        const offsetLength = this.length * this.offsetPercentage;
        
        // Calculate middle point of the axis
        const midPoint: [number, number] = [
            (start[0] + end[0]) / 2,
            (start[1] + end[1]) / 2
        ];
        
        // Calculate offset points for positive and negative sides
        const positiveStart = midPoint;
        const positiveEnd = end;
        
        const negativeStart = midPoint;
        const negativeEnd = start;
        
        // Draw positive side of axis (solid line)
        DrawingUtils.drawAxisLine(ctx, positiveStart, positiveEnd, this.color, this.handleConfig.strokeWidth / 2);
        
        // Draw negative side of axis (dashed line)
        DrawingUtils.drawAxisLine(ctx, negativeStart, negativeEnd, this.color, this.handleConfig.strokeWidth / 2, true);
        
        // Draw center marker
        ctx.beginPath();
        ctx.arc(midPoint[0], midPoint[1], 2, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        
        // Draw arrow heads at the ends of the axis
        const positiveDirection: [number, number] = [direction[0], direction[1]];
        const negativeDirection: [number, number] = [-direction[0], -direction[1]];
        
        DrawingUtils.drawArrowHead(ctx, positiveEnd, positiveDirection, this.color);
        DrawingUtils.drawArrowHead(ctx, negativeEnd, negativeDirection, this.color);
        
        // Draw handle at the current position
        this.drawHandle(ctx);
        
        // Draw label
        this.drawLabel(ctx);
    }
    
    /**
     * Draw axis label
     */
    drawLabel(ctx: CanvasRenderingContext2D): void {
        const { start, end } = this.params;
        const labelPos = VectorUtils.pointAtPosition(start, end, 1.05); // Position just beyond the end
        DrawingUtils.drawText(ctx, this.label, labelPos, this.color);
    }
}
