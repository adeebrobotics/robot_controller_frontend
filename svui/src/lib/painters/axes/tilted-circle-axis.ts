import { SegmentedAxis } from './segmented-axis';
import type { HandleConfig, AxisChangeEvent, StepMarker, MarkerClickEvent } from './axis-types';
import type { TiltedCircleAxisParams } from './axis-params';
import { DrawingUtils } from '../utils/drawing-utils';
import { degreesToRadians, radiansToDegrees } from '$lib/robo_models/interfaces/position-units';

/**
 * Implementation of a tilted circle axis
 */
export class TiltedCircleAxis extends SegmentedAxis {
    params: TiltedCircleAxisParams;
    offsetPercentage: number = 0.05; // 5% offset from the origin
    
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
        super(name, label, color, handleConfig, onChange, undefined);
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
        
        // Calculate middle angle
        const midAngle = (startAngle + endAngle) / 2;
        
        // If the handle is at rest (position = 0), place it at the middle of the arc
        if (this.handleState.currentPosition === 0) {
            return DrawingUtils.getPointOnTiltedCircle(center, radius, tiltAngle, midAngle);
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
        
        return DrawingUtils.getPointOnTiltedCircle(center, radius, tiltAngle, angle);
    }
    
    /**
     * Check if a point is on the axis
     */
    isPointOnAxis(point: [number, number]): boolean {
        const { center, radius, tiltAngle, startAngle, endAngle } = this.params;
        
        // Calculate angle from center to point in 3D space
        const dx = point[0] - center[0];
        const dy = point[1] - center[1];
        
        // Convert tilt angle to radians
        const tiltAngleRad = degreesToRadians(tiltAngle);
        
        // Calculate the distance from point to center
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // For a tilted circle, the projection onto the 2D plane creates an ellipse
        // Calculate the expected radius at this angle
        const angle = Math.atan2(dy, dx);
        
        // Calculate the expected radius of the tilted circle at this angle
        // The vertical radius is affected by the tilt
        const effectiveRadius = distance * Math.sqrt(
            Math.pow(Math.cos(angle), 2) + 
            Math.pow(Math.sin(angle) / Math.cos(tiltAngleRad), 2)
        );
        
        // Check if the point is close to the circle
        const hitThreshold = 15; // pixels - increased from 10 to make it easier to click
        if (Math.abs(radius - effectiveRadius) > hitThreshold) {
            return false;
        }
        
        // Calculate angle in the tilted plane
        // We need to reverse the projection from 3D to 2D
        const y3d_flat = -dy / Math.cos(tiltAngleRad);
        const x3d_flat = dx; // x is not affected by tilt
        
        // Calculate angle in the original flat circle
        let angleDeg = radiansToDegrees(Math.atan2(y3d_flat, x3d_flat));
        
        // Normalize angle to 0-360 range
        angleDeg = (angleDeg + 360) % 360;
        
        // Ensure the angle is within the segment range
        let normalizedStartAngle = startAngle % 360;
        let normalizedEndAngle = endAngle % 360;
        
        if (normalizedStartAngle < 0) normalizedStartAngle += 360;
        if (normalizedEndAngle < 0) normalizedEndAngle += 360;
        
        // Handle cases where the segment crosses the 0/360 boundary
        if (normalizedEndAngle < normalizedStartAngle) {
            normalizedEndAngle += 360;
            if (angleDeg < normalizedStartAngle) angleDeg += 360;
        }
        
        // Add a small angle threshold to make it easier to click
        const angleThreshold = 5; // degrees
        
        // Check if the angle is within the segment range (with threshold)
        return angleDeg >= (normalizedStartAngle - angleThreshold) && 
                angleDeg <= (normalizedEndAngle + angleThreshold);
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
        const tiltAngleRad = degreesToRadians(tiltAngle);
        
        // Calculate the angle in the tilted plane
        // We need to reverse the projection from 3D to 2D
        // For points on the tilted circle, y = y3d_tilted = y3d_flat * cos(tiltAngleRad)
        // So y3d_flat = y / cos(tiltAngleRad)
        const y3d_flat = -dy / Math.cos(tiltAngleRad);
        const x3d_flat = dx; // x is not affected by tilt
        
        // Calculate angle in the original flat circle
        let angle = radiansToDegrees(Math.atan2(y3d_flat, x3d_flat));
        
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
        
        // Calculate middle angle
        const midAngle = (normalizedStartAngle + normalizedEndAngle) / 2;
        
        // Map angle to position (-1 to 1)
        let rawPosition;
        if (angle >= midAngle) {
            // Positive side (midAngle to endAngle)
            const t = (angle - midAngle) / (normalizedEndAngle - midAngle);
            rawPosition = t; // 0...1 range
        } else {
            // Negative side (startAngle to midAngle)
            const t = (midAngle - angle) / (midAngle - normalizedStartAngle);
            rawPosition = -t; // -1...0 range
        }
        
        // Apply quantization
        const quantizedPosition = this.getQuantizedPosition(rawPosition);
        
        const oldPosition = this.handleState.currentPosition;
        this.handleState.currentPosition = quantizedPosition;
        
        if (this.handleState.isDragging && oldPosition !== quantizedPosition && this.onChange) {
            this.onChange({
                axisName: this.name,
                value: quantizedPosition
            });
        }
    }
    
    /**
     * Draw section markers for the tilted circle axis
     */
    drawSectionMarkers(ctx: CanvasRenderingContext2D): void {
        // Draw traditional tick markers when hovered or selected
        if (!this.isHovered && !this.isSelected) return;
        
        const { center, radius, tiltAngle, startAngle, endAngle } = this.params;
        
        // Calculate middle angle
        const midAngle = (startAngle + endAngle) / 2;
        
        // Calculate positive side section markers
        const sec1_2BoundaryPosAngle = midAngle + (endAngle - midAngle) * this.sectionRanges.section1.max;
        const sec2_3BoundaryPosAngle = midAngle + (endAngle - midAngle) * this.sectionRanges.section2.max;
        
        // Calculate negative side section markers
        const sec1_2BoundaryNegAngle = midAngle - (midAngle - startAngle) * this.sectionRanges.section1.max;
        const sec2_3BoundaryNegAngle = midAngle - (midAngle - startAngle) * this.sectionRanges.section2.max;
        
        // Draw section markers (positive side)
        this.drawSectionMarker(ctx, center, radius, tiltAngle, sec1_2BoundaryPosAngle);
        this.drawSectionMarker(ctx, center, radius, tiltAngle, sec2_3BoundaryPosAngle);
        
        // Draw section markers (negative side)
        this.drawSectionMarker(ctx, center, radius, tiltAngle, sec1_2BoundaryNegAngle);
        this.drawSectionMarker(ctx, center, radius, tiltAngle, sec2_3BoundaryNegAngle);
    }
    
    /**
     * Draw a section marker at the specified angle
     */
    private drawSectionMarker(
        ctx: CanvasRenderingContext2D, 
        center: [number, number], 
        radius: number, 
        tiltAngle: number, 
        angle: number
    ): void {
        // Get point on the tilted circle
        const point = DrawingUtils.getPointOnTiltedCircle(center, radius, tiltAngle, angle);
        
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
     * Draw the axis and handle
     */
    draw(ctx: CanvasRenderingContext2D): void {
        if (!ctx) return;
        
        const { center, radius, tiltAngle, startAngle, endAngle } = this.params;

        // Calculate middle angle
        const midAngle = (startAngle + endAngle) / 2;
        
        // Calculate offset (5% of the angle range)
        const offsetAngle = Math.abs(endAngle - startAngle) * this.offsetPercentage;
        
        // Calculate positive and negative sides with offset
        const positiveStartAngle = midAngle;
        const positiveEndAngle = endAngle - offsetAngle;
        
        const negativeStartAngle = startAngle + offsetAngle;
        const negativeEndAngle = midAngle;
        
        // Draw positive side of tilted circle segment (solid line)
        DrawingUtils.drawTiltedCircleSegment(
            ctx, center, radius, tiltAngle,
            positiveStartAngle, positiveEndAngle,
            this.color, this.handleConfig.strokeWidth / 2
        );
        
        // Draw negative side of tilted circle segment (dashed line)
        DrawingUtils.drawTiltedCircleSegment(
            ctx, center, radius, tiltAngle,
            negativeStartAngle, negativeEndAngle,
            this.color, this.handleConfig.strokeWidth / 2,
            true // dashed
        );
        
        // Draw center marker
        ctx.beginPath();
        ctx.arc(center[0], center[1], 2, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        
        // Draw section markers
        this.drawSectionMarkers(ctx);

        // Draw handle at the current position
        this.drawHandle(ctx);
        
        // Draw label
        this.drawLabel(ctx);
        
        // Visual feedback for selected state
        if (this.isSelected) {
            // Add glow effect by drawing an extra arc
            DrawingUtils.drawTiltedCircleSegment(
                ctx, center, radius, tiltAngle,
                startAngle, endAngle,
                this.color, this.handleConfig.strokeWidth * 1.5,
                false, // not dashed
                0.3 // alpha
            );
        }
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
