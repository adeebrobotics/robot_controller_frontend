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
            angle,
            this.params.rotation || 0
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
        
        const { center, radius, tiltAngle, startAngle, endAngle, rotation = 0 } = this.params;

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
            this.color, 2, false, 1.0, rotation
        );
        
        // Draw negative side of tilted circle segment (dashed line)
        DrawingUtils.drawTiltedCircleSegment(
            ctx, center, radius, tiltAngle,
            negativeStartAngle, negativeEndAngle,
            this.color, 2,
            true, // dashed
            1.0,
            rotation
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
        
        // Analytic derivative along increasing theta:
        // x0 = R * cos(theta), y0 = -R * sin(theta) * cos(tilt)
        // dx0/dtheta = -R * sin(theta), dy0/dtheta = -R * cos(tilt) * cos(theta)
        const thetaRad = (angle * Math.PI) / 180;
        const tiltRad = (this.params.tiltAngle * Math.PI) / 180;
        const rotRad = ((this.params.rotation || 0) * Math.PI) / 180;
        
        const dx0 = -this.params.radius * Math.sin(thetaRad);
        const dy0 = -this.params.radius * Math.cos(tiltRad) * Math.cos(thetaRad);
        
        const cosRot = Math.cos(rotRad);
        const sinRot = Math.sin(rotRad);
        
        const vx = dx0 * cosRot - dy0 * sinRot;
        const vy = dx0 * sinRot + dy0 * cosRot;
        
        const len = Math.sqrt(vx * vx + vy * vy) || 1;
        // Direction vector along arrowhead point
        const dir = isStart ? -1 : 1;
        const tangentX = (vx / len) * dir;
        const tangentY = (vy / len) * dir;
        
        const arrowLength = this.arrowSize;
        const arrowWidth = this.arrowSize * 0.6;
        
        // Arrow tip points
        const tipX = pos[0];
        const tipY = pos[1];
        
        const backX = tipX - tangentX * arrowLength;
        const backY = tipY - tangentY * arrowLength;
        
        const perpX = -tangentY * (arrowWidth / 2);
        const perpY = tangentX * (arrowWidth / 2);
        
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
        if (this.params.labelPosition) {
            DrawingUtils.drawText(ctx, this.label, this.params.labelPosition, this.color);
            return;
        }
        
        const { center, radius, tiltAngle, startAngle, endAngle, rotation = 0 } = this.params;
        const midAngle = (startAngle + endAngle) / 2;
        const labelPos = DrawingUtils.getPointOnTiltedCircle(
            center,
            radius + 18,
            tiltAngle,
            midAngle,
            rotation
        );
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
