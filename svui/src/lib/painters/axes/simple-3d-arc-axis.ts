import { BaseAxis } from './base-axis';
import type { AxisChangeEvent, MarkerClickEvent } from './axis-types';
import type { Projected3DArcAxisParams } from './axis-params';
import { DrawingUtils } from '../utils/drawing-utils';

/**
 * Simple 3D arc axis - renders true 3D-projected circular arcs for RX, RY, and RZ
 * with arrowhead click detection and hover glow highlighting.
 */
export class Simple3DArcAxis extends BaseAxis {
    params: Projected3DArcAxisParams;
    private arrowSize: number = 10;
    private clickRadius: number = 15;

    /**
     * Constructor for Simple3DArcAxis
     */
    constructor(
        name: string,
        label: string,
        color: string,
        params: Projected3DArcAxisParams,
        onChange?: (event: AxisChangeEvent) => void,
        onMarkerClick?: (event: MarkerClickEvent) => void
    ) {
        super(name, label, color, onChange, onMarkerClick);
        this.params = params;

        // Calculate arc length
        const arcLength = (Math.abs(params.endAngle - params.startAngle) / 360) * 2 * Math.PI * params.radius;
        this.length = arcLength;
    }

    /**
     * Get position on the 3D circle at given angle projected onto 2D canvas
     */
    getPositionAtAngle(angle: number): [number, number] {
        return DrawingUtils.getPointOn3DArc(
            this.params.normalAxis,
            this.params.center3D,
            this.params.radius,
            angle,
            this.params.canvasCenter || [0, 0],
            this.params.tiltAngle || 15
        );
    }

    /**
     * Check if a point is on the axis (near either arrow tip)
     */
    isPointOnAxis(point: [number, number]): boolean {
        return this.isPointNearArrowTip(point, 'start') || this.isPointNearArrowTip(point, 'end');
    }

    /**
     * Check if point is near an arrow tip
     */
    private isPointNearArrowTip(point: [number, number], tip: 'start' | 'end'): boolean {
        const angle = tip === 'start' ? this.params.startAngle : this.params.endAngle;
        const tipPos = this.getPositionAtAngle(angle);
        const distance = Math.hypot(point[0] - tipPos[0], point[1] - tipPos[1]);
        return distance <= this.clickRadius;
    }

    /**
     * Draw the 3D arc with arrows and label
     */
    draw(ctx: CanvasRenderingContext2D): void {
        if (!ctx) return;

        const {
            center3D,
            normalAxis,
            radius,
            startAngle,
            endAngle,
            tiltAngle = 15,
            canvasCenter = [0, 0]
        } = this.params;

        // Calculate middle angle
        const midAngle = (startAngle + endAngle) / 2;

        // Offset direction along arc from start towards end
        const arcDir = endAngle >= startAngle ? 1 : -1;
        const offsetAngle = Math.abs(endAngle - startAngle) * 0.04;

        const positiveStartAngle = midAngle;
        const positiveEndAngle = endAngle - arcDir * offsetAngle;

        const negativeStartAngle = startAngle + arcDir * offsetAngle;
        const negativeEndAngle = midAngle;

        // Draw positive side of arc (solid line)
        DrawingUtils.draw3DArcSegment(
            ctx,
            normalAxis,
            center3D,
            radius,
            positiveStartAngle,
            positiveEndAngle,
            this.color,
            2,
            false,
            1.0,
            canvasCenter,
            tiltAngle
        );

        // Draw negative side of arc (dashed line)
        DrawingUtils.draw3DArcSegment(
            ctx,
            normalAxis,
            center3D,
            radius,
            negativeStartAngle,
            negativeEndAngle,
            this.color,
            2,
            true,
            1.0,
            canvasCenter,
            tiltAngle
        );

        // Draw center marker in 3D projection
        const center2D = DrawingUtils.project3D(center3D, canvasCenter, tiltAngle);
        ctx.beginPath();
        ctx.arc(center2D[0], center2D[1], 2, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();

        // Draw arrow tips with hover glow
        if (this.isHovered) {
            ctx.save();
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 10;
            ctx.globalAlpha = 0.8;
            this.drawArrowTip(ctx, startAngle, true);
            this.drawArrowTip(ctx, endAngle, false);
            ctx.restore();
        }

        this.drawArrowTip(ctx, startAngle, true);
        this.drawArrowTip(ctx, endAngle, false);

        // Draw label
        this.drawLabel(ctx);
    }

    /**
     * Draw an arrow tip at the specified angle aligned with 3D projection tangent
     */
    private drawArrowTip(ctx: CanvasRenderingContext2D, angle: number, isStart: boolean): void {
        const { normalAxis, radius, tiltAngle = 15 } = this.params;
        const pos = this.getPositionAtAngle(angle);
        const tangent = DrawingUtils.getTangentOn3DArc(normalAxis, radius, angle, tiltAngle);

        const arcDir = this.params.endAngle >= this.params.startAngle ? 1 : -1;
        const dir = (isStart ? -1 : 1) * arcDir;
        const tangentX = tangent[0] * dir;
        const tangentY = tangent[1] * dir;

        const arrowLength = this.arrowSize;
        const arrowWidth = this.arrowSize * 0.6;

        const tipX = pos[0];
        const tipY = pos[1];

        const backX = tipX - tangentX * arrowLength;
        const backY = tipY - tangentY * arrowLength;

        const perpX = -tangentY * (arrowWidth / 2);
        const perpY = tangentX * (arrowWidth / 2);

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

        const {
            center3D,
            normalAxis,
            radius,
            startAngle,
            endAngle,
            tiltAngle = 15,
            canvasCenter = [0, 0]
        } = this.params;

        const midAngle = (startAngle + endAngle) / 2;
        const labelPos = DrawingUtils.getPointOn3DArc(
            normalAxis,
            center3D,
            radius + 18,
            midAngle,
            canvasCenter,
            tiltAngle
        );
        DrawingUtils.drawText(ctx, this.label, labelPos, this.color);
    }

    /**
     * Handle click on the axis (check for arrow tip clicks)
     */
    handleClick(point: [number, number]): boolean {
        if (this.isPointNearArrowTip(point, 'start')) {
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
