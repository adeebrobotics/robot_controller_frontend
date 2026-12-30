import { SegmentedAxis } from './segmented-axis';
import type { HandleConfig, AxisChangeEvent, MarkerClickEvent } from './axis-types';
import type { ArcAxisParams } from './axis-params';
import { DrawingUtils } from '../utils/drawing-utils';
import { degreesToRadians, radiansToDegrees } from '$lib/robo_models/interfaces/position-units';

/**
 * Implementation of an arc axis
 */
export class ArcAxis extends SegmentedAxis {
    params: ArcAxisParams;
    offsetPercentage: number = 0.05; // 5% offset from the origin
    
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
        super(name, label, color, handleConfig, onChange, undefined);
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
        
        // Calculate middle angle
        const midAngle = (startAngle + endAngle) / 2;
        
        // If the handle is at rest (position = 0), place it at the middle of the arc
        if (this.handleState.currentPosition === 0) {
            return DrawingUtils.getPointOnEllipticalArc(center, radiusH, radiusV, midAngle, rotation);
        }
        
        // Otherwise, calculate angle based on current position
        let angle;
        if (this.handleState.currentPosition > 0) {
            // Positive side (from midpoint to end)
            const t = this.handleState.currentPosition; // 0...1 range
            angle = midAngle + t * (endAngle - midAngle);
        } else {
            // Negative side (from start to midpoint)
            const t = -this.handleState.currentPosition; // 0...1 range
            angle = midAngle - t * (midAngle - startAngle);
        }
        
        return DrawingUtils.getPointOnEllipticalArc(center, radiusH, radiusV, angle, rotation);
    }
    
    /**
     * Check if a point is on the axis
     */
    isPointOnAxis(point: [number, number]): boolean {
        const { center, radiusH, radiusV, startAngle, endAngle, rotation } = this.params;
        
        // Calculate angle from center to point
        const dx = point[0] - center[0];
        const dy = point[1] - center[1];
        
        // Adjust for rotation
        const rotationRad = degreesToRadians(rotation);
        const rotatedDx = dx * Math.cos(-rotationRad) - dy * Math.sin(-rotationRad);
        const rotatedDy = dx * Math.sin(-rotationRad) + dy * Math.cos(-rotationRad);
        
        // Calculate distance from point to center
        const distance = Math.sqrt(rotatedDx * rotatedDx + rotatedDy * rotatedDy);
        
        // Calculate the distance to the ellipse at this angle
        const angle = Math.atan2(rotatedDy, rotatedDx);
        const ellipseRadius = (radiusH * radiusV) / 
                             Math.sqrt(Math.pow(radiusV * Math.cos(angle), 2) + 
                                      Math.pow(radiusH * Math.sin(angle), 2));
        
        // Check if the point is close to the ellipse
        const hitThreshold = 10; // pixels
        if (Math.abs(distance - ellipseRadius) > hitThreshold) {
            return false;
        }
        
        // Convert angle to degrees
        let angleDeg = radiansToDegrees(angle);
        
        // Normalize angle to 0-360 range
        angleDeg = (angleDeg + 360) % 360;
        
        // Ensure the angle is within the arc range
        let normalizedStartAngle = startAngle % 360;
        let normalizedEndAngle = endAngle % 360;
        
        if (normalizedStartAngle < 0) normalizedStartAngle += 360;
        if (normalizedEndAngle < 0) normalizedEndAngle += 360;
        
        // Handle cases where the arc crosses the 0/360 boundary
        if (normalizedEndAngle < normalizedStartAngle) {
            normalizedEndAngle += 360;
            if (angleDeg < normalizedStartAngle) angleDeg += 360;
        }
        
        // Check if the angle is within the arc range
        return angleDeg >= normalizedStartAngle && angleDeg <= normalizedEndAngle;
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
        const rotationRad = degreesToRadians(rotation);
        const rotatedDx = dx * Math.cos(-rotationRad) - dy * Math.sin(-rotationRad);
        const rotatedDy = dx * Math.sin(-rotationRad) + dy * Math.cos(-rotationRad);
        
        // Calculate angle in degrees
        let angle = radiansToDegrees(Math.atan2(rotatedDy / radiusV, rotatedDx / radiusH));
        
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
        
        // Calculate middle angle
        const midAngle = (normalizedStartAngle + normalizedEndAngle) / 2;
        
        // Map angle to position (-1 to 1)
        let newPosition;
        if (angle >= midAngle) {
            // Positive side (midAngle to endAngle)
            const t = (angle - midAngle) / (normalizedEndAngle - midAngle);
            newPosition = t; // 0...1 range
        } else {
            // Negative side (startAngle to midAngle)
            const t = (midAngle - angle) / (midAngle - normalizedStartAngle);
            newPosition = -t; // -1...0 range
        }
        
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
        
        // Calculate middle angle
        const midAngle = (startAngle + endAngle) / 2;
        
        // Calculate offset (5% of the angle range)
        const offsetAngle = Math.abs(endAngle - startAngle) * this.offsetPercentage;
        
        // Calculate positive and negative sides with offset
        const positiveStartAngle = midAngle;
        const positiveEndAngle = endAngle - offsetAngle;
        
        const negativeStartAngle = startAngle + offsetAngle;
        const negativeEndAngle = midAngle;
        
        // Draw positive side of arc (solid line)
        DrawingUtils.drawAxisArc(
            ctx, center, radiusH, radiusV, 
            positiveStartAngle, positiveEndAngle, rotation,
            this.color, this.handleConfig.strokeWidth / 2
        );
        
        // Draw negative side of arc (dashed line)
        DrawingUtils.drawAxisArc(
            ctx, center, radiusH, radiusV, 
            negativeStartAngle, negativeEndAngle, rotation,
            this.color, this.handleConfig.strokeWidth / 2,
            true // dashed
        );
        
        // Draw center marker
        ctx.beginPath();
        ctx.arc(center[0], center[1], 2, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        
        // Draw handle at the current position
        this.drawHandle(ctx);
        
        // Draw label
        this.drawLabel(ctx);
    }
    
    /**
     * Draw section markers for the arc axis
     */
    drawSectionMarkers(ctx: CanvasRenderingContext2D): void {
        // Only draw markers when the axis is hovered or selected
        if (!this.isHovered && !this.isSelected) return;
        
        const { center, radiusH, radiusV, startAngle, endAngle, rotation } = this.params;
        
        // Calculate middle angle
        const midAngle = (startAngle + endAngle) / 2;
        
        // Calculate positive side section markers
        const sec1_2BoundaryPosAngle = midAngle + (endAngle - midAngle) * this.sectionRanges.section1.max;
        const sec2_3BoundaryPosAngle = midAngle + (endAngle - midAngle) * this.sectionRanges.section2.max;
        
        // Calculate negative side section markers
        const sec1_2BoundaryNegAngle = midAngle - (midAngle - startAngle) * this.sectionRanges.section1.max;
        const sec2_3BoundaryNegAngle = midAngle - (midAngle - startAngle) * this.sectionRanges.section2.max;
        
        // Draw section markers (positive side)
        this.drawSectionMarker(ctx, center, radiusH, radiusV, rotation, sec1_2BoundaryPosAngle);
        this.drawSectionMarker(ctx, center, radiusH, radiusV, rotation, sec2_3BoundaryPosAngle);
        
        // Draw section markers (negative side)
        this.drawSectionMarker(ctx, center, radiusH, radiusV, rotation, sec1_2BoundaryNegAngle);
        this.drawSectionMarker(ctx, center, radiusH, radiusV, rotation, sec2_3BoundaryNegAngle);
    }
    
    /**
     * Draw a section marker at the specified angle
     * TODO: check if this is correct
     */
    private drawSectionMarker(
        ctx: CanvasRenderingContext2D, 
        center: [number, number], 
        radiusH: number, 
        radiusV: number, 
        rotation: number, 
        angle: number
    ): void {
        // Get point on the elliptical arc
        const point = DrawingUtils.getPointOnEllipticalArc(center, radiusH, radiusV, angle, rotation);
        
        // Calculate normalized vector from center to point
        const dx = point[0] - center[0];
        const dy = point[1] - center[1];
        const distance = Math.sqrt(dx * dx + dy * dy);
        const normalizedDx = dx / distance;
        const normalizedDy = dy / distance;
        
        // Draw small tick perpendicular to the radius
        const perpDx = -normalizedDy;
        const perpDy = normalizedDx;
        
        const tickLength = 4;
        const innerPoint: [number, number] = [
            point[0] - tickLength * perpDx,
            point[1] - tickLength * perpDy
        ];
        const outerPoint: [number, number] = [
            point[0] + tickLength * perpDx,
            point[1] + tickLength * perpDy
        ];
        
        ctx.beginPath();
        ctx.moveTo(innerPoint[0], innerPoint[1]);
        ctx.lineTo(outerPoint[0], outerPoint[1]);
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 1;
        ctx.stroke();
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
