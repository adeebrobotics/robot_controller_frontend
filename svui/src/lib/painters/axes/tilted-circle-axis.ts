import { BaseAxis } from './base-axis';
import type { HandleConfig, AxisChangeEvent } from './axis-types';
import type { TiltedCircleAxisParams } from './axis-params';
import { DrawingUtils } from '../utils/drawing-utils';

/**
 * Implementation of a tilted circle axis
 */
export class TiltedCircleAxis extends BaseAxis {
    params: TiltedCircleAxisParams;
    
    /**
     * Constructor for TiltedCircleAxis
     */
    constructor(
        name: string,
        label: string,
        color: string,
        params: TiltedCircleAxisParams,
        handleConfig: HandleConfig,
        onChange?: (event: AxisChangeEvent) => void
    ) {
        super(name, label, color, handleConfig, onChange);
        this.params = params;
        
        // Calculate length of the arc segment
        const arcLength = Math.abs(params.endAngle - params.startAngle) / 360 * 
                         2 * Math.PI * params.radius;
        this.length = arcLength;
    }
    
    /**
     * Get current handle position as [x, y] coordinates
     */
    getHandlePosition(): [number, number] {
        const { center, radius, tiltAngle, startAngle, endAngle } = this.params;
        
        // Map position (-1 to 1) to angle range
        const t = (this.handleState.currentPosition + 1) / 2; // Convert from -1...1 to 0...1
        const angle = startAngle + t * (endAngle - startAngle);
        
        return DrawingUtils.getPointOnTiltedCircle(center, radius, tiltAngle, angle);
    }
    
    /**
     * Update handle position based on mouse/touch position
     */
    updateHandleFromPoint(point: [number, number]): void {
        const { center, radius, tiltAngle, startAngle, endAngle } = this.params;
        
        // Calculate angle from center to point in 3D space
        const dx = point[0] - center[0];
        const dy = point[1] - center[1];
        
        // Convert tilt angle to radians
        const tiltAngleRad = tiltAngle * Math.PI / 180;
        
        // Calculate the angle in the tilted plane
        // We need to reverse the projection from 3D to 2D
        // For points on the tilted circle, y = y3d_tilted = y3d_flat * cos(tiltAngleRad)
        // So y3d_flat = y / cos(tiltAngleRad)
        const y3d_flat = dy / Math.cos(tiltAngleRad);
        const x3d_flat = dx; // x is not affected by tilt
        
        // Calculate angle in the original flat circle
        let angle = Math.atan2(y3d_flat, x3d_flat) * 180 / Math.PI;
        
        // Normalize angle to 0-360 range
        angle = (angle + 360) % 360;
        
        // Ensure the angle is within the segment range
        let normalizedStartAngle = startAngle % 360;
        let normalizedEndAngle = endAngle % 360;
        
        if (normalizedStartAngle < 0) normalizedStartAngle += 360;
        if (normalizedEndAngle < 0) normalizedEndAngle += 360;
        
        // Handle cases where the segment crosses the 0/360 boundary
        if (normalizedEndAngle < normalizedStartAngle) {
            normalizedEndAngle += 360;
            if (angle < normalizedStartAngle) angle += 360;
        }
        
        // Clamp angle to segment range
        angle = Math.max(normalizedStartAngle, Math.min(normalizedEndAngle, angle));
        
        // Map angle to position (-1 to 1)
        const t = (angle - normalizedStartAngle) / (normalizedEndAngle - normalizedStartAngle);
        const newPosition = t * 2 - 1; // Convert from 0...1 to -1...1
        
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
        
        const { center, radius, tiltAngle, startAngle, endAngle } = this.params;
        
        // Draw base tilted circle segment
        DrawingUtils.drawTiltedCircleSegment(
            ctx, center, radius, tiltAngle,
            startAngle, endAngle,
            '#d1d5db', this.handleConfig.strokeWidth
        );
        
        // Draw center marker
        ctx.beginPath();
        ctx.arc(center[0], center[1], 2, 0, Math.PI * 2);
        ctx.fillStyle = '#d1d5db';
        ctx.fill();
        
        // Calculate middle angle
        const midAngle = (startAngle + endAngle) / 2;
        
        // Draw colored part of tilted circle segment
        const t = (this.handleState.currentPosition + 1) / 2; // Convert from -1...1 to 0...1
        const handleAngle = startAngle + t * (endAngle - startAngle);
        
        // If handle is to the right/positive side of the middle
        if (this.handleState.currentPosition >= 0) {
            DrawingUtils.drawTiltedCircleSegment(
                ctx, center, radius, tiltAngle,
                midAngle, handleAngle,
                this.color, this.handleConfig.strokeWidth
            );
        } else {
            // If handle is to the left/negative side of the middle
            DrawingUtils.drawTiltedCircleSegment(
                ctx, center, radius, tiltAngle,
                handleAngle, midAngle,
                this.color, this.handleConfig.strokeWidth
            );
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
        const { center, radius, tiltAngle, endAngle } = this.params;
        // Position label at the end of the segment
        const labelPos = DrawingUtils.getPointOnTiltedCircle(
            center, radius * 1.1, tiltAngle, endAngle
        );
        DrawingUtils.drawText(ctx, this.label, labelPos, this.color);
    }
}
