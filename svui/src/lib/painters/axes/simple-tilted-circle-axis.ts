import { BaseAxis } from './base-axis';
import type { AxisChangeEvent, MarkerClickEvent } from './axis-types';
import type { TiltedCircleAxisParams } from './axis-params';
import { DrawingUtils } from '../utils/drawing-utils';

/**
 * Simple tilted circle axis - just draws arrows and handles clicks at endpoints
 */
export class SimpleTiltedCircleAxis extends BaseAxis {
    params: TiltedCircleAxisParams;
    private arrowSize: number = 10;
    private clickRadius: number = 15;
    
    /**
     * Constructor for SimpleTiltedCircleAxis
     */
    constructor(
        name: string,
        label: string,
        color: string,
        params: TiltedCircleAxisParams,
        onChange?: (event: AxisChangeEvent) => void,
        onMarkerClick?: (event: MarkerClickEvent) => void
    ) {
        super(name, label, color, onChange, onMarkerClick);
        this.params = params;
        
        // Calculate arc length
        const arcLength = Math.abs(params.endAngle - params.startAngle) / 360 * 
                         2 * Math.PI * params.radius;
        this.length = arcLength;
    }
    
    /**
     * Get position on the tilted circle at given angle
     */
    private getPositionAtAngle(angle: number): [number, number] {
        return DrawingUtils.getPointOnTiltedCircle(
            this.params.center, 
            this.params.radius, 
            this.params.tiltAngle, 
            angle
        );
    }
    
    /**
     * Check if a point is on the axis
     */
    isPointOnAxis(point: [number, number]): boolean {
        // Check if point is near either arrow tip
        return this.isPointNearArrowTip(point, 'start') || this.isPointNearArrowTip(point, 'end');
    }
    
    /**
     * Check if point is near an arrow tip
     */
    private isPointNearArrowTip(point: [number, number], tip: 'start' | 'end'): boolean {
        const angle = tip === 'start' ? this.params.startAngle : this.params.endAngle;
        const tipPos = this.getPositionAtAngle(angle);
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
        
        const { center, radius, tiltAngle, startAngle, endAngle } = this.params;

        // Calculate middle angle
        const midAngle = (startAngle + endAngle) / 2;
        
        // Calculate offset (5% of the angle range)
        const offsetAngle = Math.abs(endAngle - startAngle) * 0.05;
        
        // Calculate positive and negative sides with offset
        const positiveStartAngle = midAngle;
        const positiveEndAngle = endAngle - offsetAngle;
        
        const negativeStartAngle = startAngle + offsetAngle;
        const negativeEndAngle = midAngle;
        
        // Draw positive side of tilted circle segment (solid line)
        DrawingUtils.drawTiltedCircleSegment(
            ctx, center, radius, tiltAngle,
            positiveStartAngle, positiveEndAngle,
            this.color, 2
        );
        
        // Draw negative side of tilted circle segment (dashed line)
        DrawingUtils.drawTiltedCircleSegment(
            ctx, center, radius, tiltAngle,
            negativeStartAngle, negativeEndAngle,
            this.color, 2,
            true // dashed
        );
        
        // Draw center marker
        ctx.beginPath();
        ctx.arc(center[0], center[1], 2, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        
        // Draw arrow tips with hover highlighting
        if (this.isHovered) {
            // Draw glow effect for hovered arrow tips
            ctx.save();
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 10;
            ctx.globalAlpha = 0.8;
            this.drawArrowTip(ctx, this.params.startAngle, true);
            this.drawArrowTip(ctx, this.params.endAngle, false);
            ctx.restore();
        }
        
        this.drawArrowTip(ctx, this.params.startAngle, true);
        this.drawArrowTip(ctx, this.params.endAngle, false);
        
        // Draw label
        this.drawLabel(ctx);
    }
    
    /**
     * Draw an arrow tip at the specified angle
     */
    private drawArrowTip(ctx: CanvasRenderingContext2D, angle: number, isStart: boolean): void {
        const pos = this.getPositionAtAngle(angle);
        
        // Calculate tangent direction for the tilted circle
        const radians = (angle * Math.PI) / 180;
        const tiltRadians = (this.params.tiltAngle * Math.PI) / 180;
        
        // Calculate the tangent vector at this point on the tilted circle
        let tangentAngle = radians + Math.PI / 2;
        if (isStart) tangentAngle += Math.PI; // Reverse direction for start arrow
        
        // Apply tilt transformation to the tangent direction
        const tangentX = Math.cos(tangentAngle) * Math.cos(tiltRadians);
        const tangentY = Math.sin(tangentAngle) * Math.sin(tiltRadians) + Math.cos(tangentAngle) * Math.sin(tiltRadians);
        
        // Normalize the tangent vector
        const tangentLength = Math.sqrt(tangentX * tangentX + tangentY * tangentY);
        const normalizedTangentX = tangentX / tangentLength;
        const normalizedTangentY = tangentY / tangentLength;
        
        const arrowLength = this.arrowSize;
        const arrowWidth = this.arrowSize * 0.6;
        
        // Arrow tip points
        const tipX = pos[0];
        const tipY = pos[1];
        
        const backX = tipX - normalizedTangentX * arrowLength;
        const backY = tipY - normalizedTangentY * arrowLength;
        
        const perpX = -normalizedTangentY * arrowWidth / 2;
        const perpY = normalizedTangentX * arrowWidth / 2;
        
        // Draw arrow
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(backX + perpX, backY + perpY);
        ctx.lineTo(backX - perpX, backY - perpY);
        ctx.closePath();
        ctx.fill();
    }
    
    /**
     * Draw axis label
     */
    drawLabel(ctx: CanvasRenderingContext2D): void {
        const { center } = this.params;
        const labelPos: [number, number] = [center[0], center[1] - 70];
        DrawingUtils.drawText(ctx, this.label, labelPos, this.color);
    }
    
    /**
     * Handle click on the axis (check for arrow tip clicks)
     */
    handleClick(point: [number, number]): boolean {
        if (this.isPointNearArrowTip(point, 'start')) {
            // Clicked start direction (negative)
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
        } else if (this.isPointNearArrowTip(point, 'end')) {
            // Clicked end direction (positive)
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
