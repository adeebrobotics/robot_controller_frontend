import { BaseAxis } from './base-axis';
import type { HandleConfig, AxisChangeEvent } from './axis-types';
import type { ArcAxisParams } from './axis-params';
import { DrawingUtils } from '../utils/drawing-utils';

/**
 * Implementation of an arc axis
 */
export class ArcAxis extends BaseAxis {
    params: ArcAxisParams;
    
    /**
     * Constructor for ArcAxis
     */
    constructor(
        name: string,
        label: string,
        color: string,
        params: ArcAxisParams,
        handleConfig: HandleConfig,
        onChange?: (event: AxisChangeEvent) => void
    ) {
        super(name, label, color, handleConfig, onChange);
        this.params = params;
        
        // Calculate length of the arc
        const arcLength = Math.abs(params.endAngle - params.startAngle) / 360 * 
                         2 * Math.PI * Math.max(params.radiusH, params.radiusV);
        this.length = arcLength;
    }
    
    /**
     * Get current handle position as [x, y] coordinates
     */
    getHandlePosition(): [number, number] {
        const { center, radiusH, radiusV, startAngle, endAngle, rotation } = this.params;
        
        // Map position (-1 to 1) to angle range
        const t = (this.handleState.currentPosition + 1) / 2; // Convert from -1...1 to 0...1
        const angle = startAngle + t * (endAngle - startAngle);
        
        return DrawingUtils.getPointOnEllipticalArc(center, radiusH, radiusV, angle, rotation);
    }
    
    /**
     * Update handle position based on mouse/touch position
     */
    updateHandleFromPoint(point: [number, number]): void {
        const { center, radiusH, radiusV, startAngle, endAngle, rotation } = this.params;
        
        // Calculate angle from center to point
        const dx = point[0] - center[0];
        const dy = point[1] - center[1];
        
        // Adjust for rotation
        const rotationRad = rotation * Math.PI / 180;
        const rotatedDx = dx * Math.cos(-rotationRad) - dy * Math.sin(-rotationRad);
        const rotatedDy = dx * Math.sin(-rotationRad) + dy * Math.cos(-rotationRad);
        
        // Calculate angle in degrees
        let angle = Math.atan2(rotatedDy / radiusV, rotatedDx / radiusH) * 180 / Math.PI;
        
        // Normalize angle to 0-360 range
        angle = (angle + 360) % 360;
        
        // Ensure the angle is within the arc range
        let normalizedStartAngle = startAngle % 360;
        let normalizedEndAngle = endAngle % 360;
        
        if (normalizedStartAngle < 0) normalizedStartAngle += 360;
        if (normalizedEndAngle < 0) normalizedEndAngle += 360;
        
        // Handle cases where the arc crosses the 0/360 boundary
        if (normalizedEndAngle < normalizedStartAngle) {
            normalizedEndAngle += 360;
            if (angle < normalizedStartAngle) angle += 360;
        }
        
        // Clamp angle to arc range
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
        
        const { center, radiusH, radiusV, startAngle, endAngle, rotation } = this.params;
        
        // Draw base arc
        DrawingUtils.drawAxisArc(
            ctx, center, radiusH, radiusV, 
            startAngle, endAngle, rotation,
            '#d1d5db', this.handleConfig.strokeWidth
        );
        
        // Draw center marker
        ctx.beginPath();
        ctx.arc(center[0], center[1], 2, 0, Math.PI * 2);
        ctx.fillStyle = '#d1d5db';
        ctx.fill();
        
        // Calculate middle angle
        const midAngle = (startAngle + endAngle) / 2;
        
        // Draw colored part of arc
        const t = (this.handleState.currentPosition + 1) / 2; // Convert from -1...1 to 0...1
        const handleAngle = startAngle + t * (endAngle - startAngle);
        
        // If handle is to the right/positive side of the middle
        if (this.handleState.currentPosition >= 0) {
            DrawingUtils.drawAxisArc(
                ctx, center, radiusH, radiusV,
                midAngle, handleAngle, rotation,
                this.color, this.handleConfig.strokeWidth
            );
        } else {
            // If handle is to the left/negative side of the middle
            DrawingUtils.drawAxisArc(
                ctx, center, radiusH, radiusV,
                handleAngle, midAngle, rotation,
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
        const { center, radiusH, radiusV, endAngle, rotation } = this.params;
        // Position label at the end of the arc
        const labelPos = DrawingUtils.getPointOnEllipticalArc(
            center, radiusH * 1.1, radiusV * 1.1, endAngle, rotation
        );
        DrawingUtils.drawText(ctx, this.label, labelPos, this.color);
    }
}
