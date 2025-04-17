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
        return VectorUtils.pointAtPosition(
            this.params.start,
            this.params.end,
            (this.handleState.currentPosition + 1) / 2 // Convert from -1...1 to 0...1
        );
    }
    
    /**
     * Update handle position based on mouse/touch position
     */
    updateHandleFromPoint(point: [number, number]): void {
        // Project the point onto the axis line
        const newPosition = VectorUtils.projectPointOnLine(
            this.params.start,
            this.params.end,
            point
        );
        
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
        
        // Calculate middle point of the axis
        const midPoint: [number, number] = [
            (start[0] + end[0]) / 2,
            (start[1] + end[1]) / 2
        ];
        
        // Draw base axis line
        DrawingUtils.drawAxisLine(ctx, start, end, '#d1d5db', this.handleConfig.strokeWidth);
        
        // Draw center marker
        ctx.beginPath();
        ctx.arc(midPoint[0], midPoint[1], 2, 0, Math.PI * 2);
        ctx.fillStyle = '#d1d5db';
        ctx.fill();
        
        // Draw colored part of axis
        const handlePos = this.getHandlePosition();
        
        // If handle is to the right/positive side of the middle
        if (this.handleState.currentPosition >= 0) {
            DrawingUtils.drawAxisLine(ctx, midPoint, handlePos, this.color, this.handleConfig.strokeWidth);
        } else {
            // If handle is to the left/negative side of the middle
            DrawingUtils.drawAxisLine(ctx, handlePos, midPoint, this.color, this.handleConfig.strokeWidth);
        }
        
        // Draw handle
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
