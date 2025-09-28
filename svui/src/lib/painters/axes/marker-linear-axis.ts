import { SegmentedAxis } from './segmented-axis';
import type { HandleConfig, AxisChangeEvent, StepMarker, MarkerClickEvent } from './axis-types';
import { type LinearAxisParams } from './axis-params';
import { VectorUtils } from '../utils/vector-utils';
import { DrawingUtils } from '../utils/drawing-utils';

/**
 * Implementation of a linear axis with clickable markers only
 */
export class MarkerLinearAxis extends SegmentedAxis {
    params: LinearAxisParams;
    
    /**
     * Constructor for MarkerLinearAxis
     */
    constructor(
        name: string,
        label: string,
        color: string,
        params: LinearAxisParams,
        handleConfig: HandleConfig,
        onChange?: (event: AxisChangeEvent) => void,
        onMarkerClick?: (event: MarkerClickEvent) => void
    ) {
        super(name, label, color, handleConfig, onChange, onMarkerClick);
        this.params = params;
        
        // Calculate length of the axis
        this.length = VectorUtils.distance(params.start, params.end);
        
        // Always initialize step markers
        this.initializeStepMarkers();
    }
    
    /**
     * Initialize step markers for the linear axis
     */
    protected initializeStepMarkers(): void {
        this.stepMarkers = [];
        
        const { start, end } = this.params;
        const midPoint: [number, number] = [
            (start[0] + end[0]) / 2,
            (start[1] + end[1]) / 2
        ];
        
        // Create markers for positive direction
        const sec1_2BoundaryPos = VectorUtils.pointAtPosition(midPoint, end, this.sectionRanges.section1.max);
        const sec2_3BoundaryPos = VectorUtils.pointAtPosition(midPoint, end, this.sectionRanges.section2.max);
        
        // Create markers for negative direction  
        const sec1_2BoundaryNeg = VectorUtils.pointAtPosition(midPoint, start, this.sectionRanges.section1.max);
        const sec2_3BoundaryNeg = VectorUtils.pointAtPosition(midPoint, start, this.sectionRanges.section2.max);
        
        // Add positive direction markers
        this.stepMarkers.push({
            id: `${this.name}_pos_1`,
            position: sec1_2BoundaryPos,
            value: 0.25, // Step level 1
            isClicked: false,
            section: 'positive',
            stepLevel: 1
        });
        
        this.stepMarkers.push({
            id: `${this.name}_pos_2`,
            position: sec2_3BoundaryPos,
            value: 0.75, // Step level 2
            isClicked: false,
            section: 'positive',
            stepLevel: 2
        });
        
        // Add negative direction markers
        this.stepMarkers.push({
            id: `${this.name}_neg_1`,
            position: sec1_2BoundaryNeg,
            value: -0.25, // Step level 1
            isClicked: false,
            section: 'negative',
            stepLevel: 1
        });
        
        this.stepMarkers.push({
            id: `${this.name}_neg_2`,
            position: sec2_3BoundaryNeg,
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
        const { start, end } = this.params;
        const midPoint: [number, number] = [
            (start[0] + end[0]) / 2,
            (start[1] + end[1]) / 2
        ];
        return midPoint;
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
     * Draw section markers (only markers, no arrows)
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
        DrawingUtils.drawAxisLine(ctx, positiveStart, positiveEnd, this.color, this.handleConfig.strokeWidth / 2);
        
        // Draw negative side of axis (dashed line)
        DrawingUtils.drawAxisLine(ctx, negativeStart, negativeEnd, this.color, this.handleConfig.strokeWidth / 2, true);
        
        // Draw center marker
        ctx.beginPath();
        ctx.arc(midPoint[0], midPoint[1], 2, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        
        // Draw arrow heads at the ends of the axis
        const positiveDirection: [number, number] = [direction[0], direction[1]];
        const negativeDirection: [number, number] = [-direction[0], -direction[1]];
        
        DrawingUtils.drawArrowHead(ctx, positiveEnd, positiveDirection, this.color);
        DrawingUtils.drawArrowHead(ctx, negativeEnd, negativeDirection, this.color);
        
        // Draw step markers
        this.drawSectionMarkers(ctx);
        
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