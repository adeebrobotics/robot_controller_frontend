import { SegmentedAxis } from './segmented-axis';
import type { HandleConfig, AxisChangeEvent, StepMarker, MarkerClickEvent } from './axis-types';
import type { TiltedCircleAxisParams } from './axis-params';
import { DrawingUtils } from '../utils/drawing-utils';

/**
 * Implementation of a tilted circle axis with clickable markers only
 */
export class MarkerTiltedCircleAxis extends SegmentedAxis {
    params: TiltedCircleAxisParams;
    
    /**
     * Constructor for MarkerTiltedCircleAxis
     */
    constructor(
        name: string,
        label: string,
        color: string,
        params: TiltedCircleAxisParams,
        handleConfig: HandleConfig,
        onChange?: (event: AxisChangeEvent) => void,
        onMarkerClick?: (event: MarkerClickEvent) => void
    ) {
        super(name, label, color, handleConfig, onChange, onMarkerClick);
        this.params = params;
        
        // Calculate length of the arc segment
        const arcLength = Math.abs(params.endAngle - params.startAngle) / 360 * 
                         2 * Math.PI * params.radius;
        this.length = arcLength;
        
        // Always initialize step markers
        this.initializeStepMarkers();
    }
    
    /**
     * Initialize step markers for the tilted circle axis
     */
    protected initializeStepMarkers(): void {
        this.stepMarkers = [];
        
        const { center, radius, tiltAngle, startAngle, endAngle } = this.params;
        const midAngle = (startAngle + endAngle) / 2;
        
        // Calculate marker angles based on section ranges
        const sec1_2AnglePos = midAngle + this.sectionRanges.section1.max * (endAngle - midAngle);
        const sec2_3AnglePos = midAngle + this.sectionRanges.section2.max * (endAngle - midAngle);
        
        const sec1_2AngleNeg = midAngle - this.sectionRanges.section1.max * (midAngle - startAngle);
        const sec2_3AngleNeg = midAngle - this.sectionRanges.section2.max * (midAngle - startAngle);
        
        // Get positions for markers
        const pos1_2 = DrawingUtils.getPointOnTiltedCircle(center, radius, tiltAngle, sec1_2AnglePos);
        const pos2_3 = DrawingUtils.getPointOnTiltedCircle(center, radius, tiltAngle, sec2_3AnglePos);
        const neg1_2 = DrawingUtils.getPointOnTiltedCircle(center, radius, tiltAngle, sec1_2AngleNeg);
        const neg2_3 = DrawingUtils.getPointOnTiltedCircle(center, radius, tiltAngle, sec2_3AngleNeg);
        
        // Add positive direction markers
        this.stepMarkers.push({
            id: `${this.name}_pos_1`,
            position: pos1_2,
            value: 0.25, // Step level 1
            isClicked: false,
            section: 'positive',
            stepLevel: 1
        });
        
        this.stepMarkers.push({
            id: `${this.name}_pos_2`,
            position: pos2_3,
            value: 0.75, // Step level 2
            isClicked: false,
            section: 'positive',
            stepLevel: 2
        });
        
        // Add negative direction markers
        this.stepMarkers.push({
            id: `${this.name}_neg_1`,
            position: neg1_2,
            value: -0.25, // Step level 1
            isClicked: false,
            section: 'negative',
            stepLevel: 1
        });
        
        this.stepMarkers.push({
            id: `${this.name}_neg_2`,
            position: neg2_3,
            value: -0.75, // Step level 2
            isClicked: false,
            section: 'negative',
            stepLevel: 2
        });
    }
    
    /**
     * Get current handle position (not used in marker mode but required by base class)
     */
    getHandlePosition(): [number, number] {
        const { center } = this.params;
        return center;
    }
    
    /**
     * Check if a point is on the axis (not used in marker mode)
     */
    isPointOnAxis(point: [number, number]): boolean {
        return false; // Disable handle interaction
    }
    
    /**
     * Update handle from point (not used in marker mode)
     */
    updateHandleFromPoint(point: [number, number]): void {
        // No-op for marker mode
    }
    
    /**
     * Draw section markers (only markers, no tick marks)
     */
    drawSectionMarkers(ctx: CanvasRenderingContext2D): void {
        // Always draw step markers
        this.drawStepMarkers(ctx);
    }

    /**
     * Draw the axis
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
        
        // Draw step markers
        this.drawSectionMarkers(ctx);
        
        // Draw label
        this.drawLabel(ctx);
    }
    
    /**
     * Draw axis label
     */
    drawLabel(ctx: CanvasRenderingContext2D): void {
        const { center } = this.params;
        const labelPos: [number, number] = [center[0], center[1] - 70];
        DrawingUtils.drawText(ctx, this.label, labelPos, this.color);
    }
} 