import { BaseAxis } from './base-axis';
import type { AxisChangeEvent, MarkerClickEvent } from './axis-types';
import { type LinearAxisParams } from './axis-params';
import { DrawingUtils } from '../utils/drawing-utils';
import { VectorUtils } from '../utils/vector-utils';

/**
 * Simple linear axis - just draws arrows and handles clicks at endpoints
 */
export class SimpleLinearAxis extends BaseAxis {
    params: LinearAxisParams;
    private arrowSize: number = 12;
    private clickRadius: number = 15;
    
    /**
     * Constructor for SimpleLinearAxis
     */
    constructor(
        name: string,
        label: string,
        color: string,
        params: LinearAxisParams,
        onChange?: (event: AxisChangeEvent) => void,
        onMarkerClick?: (event: MarkerClickEvent) => void
    ) {
        super(name, label, color, onChange, onMarkerClick);
        this.params = params;
        
        // Calculate length of the axis
        this.length = Math.sqrt(
            Math.pow(params.end[0] - params.start[0], 2) + 
            Math.pow(params.end[1] - params.start[1], 2)
        );
    }
    
    /**
     * Check if a point is on the axis
     */
    isPointOnAxis(point: [number, number]): boolean {
        // Check if point is near either arrow head
        return this.isPointNearArrowHead(point, 'start') || this.isPointNearArrowHead(point, 'end');
    }
    
    /**
     * Check if point is near an arrow head
     */
    private isPointNearArrowHead(point: [number, number], tip: 'start' | 'end'): boolean {
        const tipPos = tip === 'start' ? this.params.start : this.params.end;
        const distance = Math.sqrt(
            Math.pow(point[0] - tipPos[0], 2) + 
            Math.pow(point[1] - tipPos[1], 2)
        );
        return distance <= this.clickRadius;
    }
    
    /**
     * Draw the axis with arrows
     */
    draw(ctx: CanvasRenderingContext2D): void {
        if (!ctx) return;
        
        const { start, end } = this.params;
        
        // Calculate direction vector for the axis
        const direction: [number, number] = [
            end[0] - start[0],
            end[1] - start[1]
        ];
        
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
        DrawingUtils.drawAxisLine(ctx, positiveStart, positiveEnd, this.color, 2);
        
        // Draw negative side of axis (dashed line)
        DrawingUtils.drawAxisLine(ctx, negativeStart, negativeEnd, this.color, 2, true);
        
        // Draw center marker
        ctx.beginPath();
        ctx.arc(midPoint[0], midPoint[1], 2, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        
        // Draw arrow heads at the ends of the axis
        const positiveDirection: [number, number] = [direction[0], direction[1]];
        const negativeDirection: [number, number] = [-direction[0], -direction[1]];
        
        // Add hover highlighting
        if (this.isHovered) {
            // Draw glow effect for hovered arrow heads
            ctx.save();
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 10;
            ctx.globalAlpha = 0.8;
            DrawingUtils.drawArrowHead(ctx, positiveEnd, positiveDirection, this.color);
            DrawingUtils.drawArrowHead(ctx, negativeEnd, negativeDirection, this.color);
            ctx.restore();
        }
        
        DrawingUtils.drawArrowHead(ctx, positiveEnd, positiveDirection, this.color);
        DrawingUtils.drawArrowHead(ctx, negativeEnd, negativeDirection, this.color);
        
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
    
    /**
     * Handle click on the axis (check for arrow head clicks)
     */
    handleClick(point: [number, number]): boolean {
        if (this.isPointNearArrowHead(point, 'start')) {
            // Clicked negative direction
            if (this.onMarkerClick) {
                this.onMarkerClick({
                    axisName: this.name,
                    markerId: `${this.name}-negative`,
                    stepValue: -1,
                    direction: 'negative',
                    stepLevel: 1
                });
            }
            return true;
        } else if (this.isPointNearArrowHead(point, 'end')) {
            // Clicked positive direction
            if (this.onMarkerClick) {
                this.onMarkerClick({
                    axisName: this.name,
                    markerId: `${this.name}-positive`,
                    stepValue: 1,
                    direction: 'positive',
                    stepLevel: 1
                });
            }
            return true;
        }
        return false;
    }
}
