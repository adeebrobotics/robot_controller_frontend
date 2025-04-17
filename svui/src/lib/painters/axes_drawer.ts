// Arbitrarily oriented axes drawer with elastic tethering

// ===== TYPES AND INTERFACES =====

/**
 * Configuration for handle appearance and behavior
 */
export interface HandleConfig {
    radius: number;
    strokeWidth: number;
    color: string;
    relPosition: number; // Default position (-1 to 1) along the axis, with 0 at the center
    animationDuration: number; // Duration of the return animation in milliseconds
}

/**
 * State of the handle
 */
export interface HandleState {
    currentPosition: number; // Current position (-1 to 1) along the axis, with 0 at the center
    isDragging: boolean; // Whether the handle is being dragged
    animating: boolean; // Whether the handle is currently animating back to origin
    animationStartTime: number; // When the animation started
    animationStartPosition: number; // Position when animation started
}

/**
 * Event emitted when an axis value changes
 */
export interface AxisChangeEvent {
    axisName: string;
    value: number;
}

// ===== VECTOR UTILITIES =====

/**
 * Vector utility functions for working with points and lines
 */
export const VectorUtils = {
    /**
     * Calculate distance between two points
     */
    distance: (p1: [number, number], p2: [number, number]): number => {
        return Math.sqrt(Math.pow(p2[0] - p1[0], 2) + Math.pow(p2[1] - p1[1], 2));
    },
    
    /**
     * Linear interpolation between two points
     */
    lerp: (p1: [number, number], p2: [number, number], t: number): [number, number] => {
        return [
            p1[0] + (p2[0] - p1[0]) * t,
            p1[1] + (p2[1] - p1[1]) * t
        ];
    },
    
    /**
     * Get point at relative position along a line
     * @param start - Start point of the line
     * @param end - End point of the line
     * @param position - Position from -1 to 1, where 0 is the middle of the line
     */
    pointAtPosition: (start: [number, number], end: [number, number], position: number): [number, number] => {
        // Convert position from -1...1 to 0...1 for interpolation
        const t = (position + 1) / 2;
        return [
            start[0] + (end[0] - start[0]) * t,
            start[1] + (end[1] - start[1]) * t
        ];
    },
    
    /**
     * Project a point onto a line and return relative position (-1 to 1)
     * @param start - Start point of the line
     * @param end - End point of the line
     * @param point - Point to project onto the line
     * @returns Position from -1 to 1, where 0 is the middle of the line
     */
    projectPointOnLine: (start: [number, number], end: [number, number], point: [number, number]): number => {
        const lineVector = [end[0] - start[0], end[1] - start[1]];
        const pointVector = [point[0] - start[0], point[1] - start[1]];
        
        // Calculate dot product
        const dotProduct = lineVector[0] * pointVector[0] + lineVector[1] * pointVector[1];
        
        // Calculate squared length of line
        const lineLength = lineVector[0] * lineVector[0] + lineVector[1] * lineVector[1];
        
        // Calculate projection ratio (clamped between 0 and 1)
        const ratio = Math.max(0, Math.min(1, dotProduct / lineLength));
        
        // Convert from 0...1 to -1...1
        return ratio * 2 - 1;
    }
};

// ===== ANIMATION UTILITIES =====

/**
 * Animation utilities for smooth movement
 */
export const AnimationUtils = {
    /**
     * Ease out cubic function for smooth deceleration
     * @param t - Time progress from 0 to 1
     * @returns Eased value from 0 to 1
     */
    easeOutCubic: (t: number): number => {
        return 1 - Math.pow(1 - t, 3);
    },
    
    /**
     * Calculate the current position during animation
     * @param startPos - Starting position
     * @param endPos - Ending position (usually origin)
     * @param progress - Animation progress from 0 to 1
     * @returns Current position
     */
    calculateAnimationPosition: (startPos: number, endPos: number, progress: number): number => {
        // Use ease out cubic for smooth deceleration toward the end
        const easedProgress = AnimationUtils.easeOutCubic(progress);
        return startPos + (endPos - startPos) * easedProgress;
    }
};

// ===== DRAWING UTILITIES =====

/**
 * Drawing utilities for rendering axes and handles
 */
export const DrawingUtils = {
    /**
     * Draw an axis line
     */
    drawAxisLine: (ctx: CanvasRenderingContext2D, start: [number, number], end: [number, number], color: string, strokeWidth: number): void => {
        ctx.beginPath();
        ctx.moveTo(start[0], start[1]);
        ctx.lineTo(end[0], end[1]);
        ctx.strokeStyle = color;
        ctx.lineWidth = strokeWidth;
        ctx.lineCap = 'round';
        ctx.stroke();
    },

    /**
     * Draw an arc-like axis. 
     * @param ctx - Canvas context
     * @param center - Center point of the arc
     * @param rh - Horizontal radius of the arc
     * @param rv - Vertical radius of the arc
     * @param startAngle - Start angle in degrees
     * @param endAngle - End angle in degrees
     * @param rotation - Rotation of the arc, in degrees
     * @param color - Color of the axis
     * @param strokeWidth - Width of the axis
     */
    drawAxisArc: (ctx: CanvasRenderingContext2D,
                  center: [number, number],
                  rh: number, // horizontal radius
                  rv: number, // vertical radius
                  startAngle: number, // Start angle in degrees
                  endAngle: number, // End angle in degrees
                  rotation: number, // Rotation of the arc, in degrees
                  color: string,
                  strokeWidth: number): void => {
        // Save the current context state
        ctx.save();
        
        // Convert angles to radians
        const startRad = startAngle * Math.PI / 180;
        const endRad = endAngle * Math.PI / 180;
        const rotationRad = rotation * Math.PI / 180;
        
        // Translate to the center of the ellipse
        ctx.translate(center[0], center[1]);
        
        // Rotate the context
        ctx.rotate(rotationRad);
        
        // Start drawing
        ctx.beginPath();
        
        // Draw the elliptical arc
        // Note: Canvas doesn't have a direct method for drawing elliptical arcs with rotation
        // We need to use the ellipse method which takes into account the x and y radius
        ctx.ellipse(
            0, 0, // Center (already translated)
            rh, rv, // Horizontal and vertical radius
            0, // Rotation of the ellipse in radians (already rotated the context)
            startRad, endRad, // Start and end angles
            false // Counterclockwise flag (false for clockwise)
        );
        
        // Set stroke style
        ctx.strokeStyle = color;
        ctx.lineWidth = strokeWidth;
        ctx.lineCap = 'round';
        
        // Draw the path
        ctx.stroke();
        
        // Restore the context to its original state
        ctx.restore();
    },
    
    /**
     * Get point on elliptical arc at a specific angle
     * @param center - Center point of the arc
     * @param rh - Horizontal radius of the arc
     * @param rv - Vertical radius of the arc
     * @param angle - Angle in degrees
     * @param rotation - Rotation of the arc, in degrees
     * @returns Point coordinates [x, y]
     */
    getPointOnEllipticalArc: (
        center: [number, number],
        rh: number,
        rv: number,
        angle: number,
        rotation: number
    ): [number, number] => {
        // Convert angles to radians
        const angleRad = angle * Math.PI / 180;
        const rotationRad = rotation * Math.PI / 180;
        
        // Calculate point on ellipse before rotation
        const x = rh * Math.cos(angleRad);
        const y = rv * Math.sin(angleRad);
        
        // Apply rotation
        const rotatedX = x * Math.cos(rotationRad) - y * Math.sin(rotationRad);
        const rotatedY = x * Math.sin(rotationRad) + y * Math.cos(rotationRad);
        
        // Translate to center
        return [
            center[0] + rotatedX,
            center[1] + rotatedY
        ];
    },

    /**
     * Draw a tilted circle segment.
     * @param ctx - Canvas context
     * @param center - Center point of the circle
     * @param radius - Radius of the circle
     * @param tiltAngle - Angle to tilt the circle in degrees (0 = flat on XY plane, 90 = vertical)
     * @param startAngle - Start angle in degrees
     * @param endAngle - End angle in degrees
     * @param color - Color of the segment
     * @param strokeWidth - Width of the segment
     */
    drawTiltedCircleSegment: (
        ctx: CanvasRenderingContext2D,
        center: [number, number],
        radius: number,
        tiltAngle: number, // Tilt angle in degrees
        startAngle: number, // Start angle in degrees
        endAngle: number, // End angle in degrees
        color: string,
        strokeWidth: number
    ): void => {
        // Save the current context state
        ctx.save();
        
        // Convert angles to radians
        const tiltAngleRad = tiltAngle * Math.PI / 180;
        const startAngleRad = startAngle * Math.PI / 180;
        const endAngleRad = endAngle * Math.PI / 180;
        
        // Set drawing style
        ctx.strokeStyle = color;
        ctx.lineWidth = strokeWidth;
        ctx.lineCap = 'round';
        
        ctx.beginPath();
        
        // Define the angle step for drawing smooth curves
        const angleStep = 0.02; // Smaller step = smoother curve
        let firstPoint = true;
        
        // Loop from start angle to end angle
        for (let angle = startAngleRad; angle <= endAngleRad; angle += angleStep) {
            // Calculate 3D coordinates of a point on a flat circle in the XY plane
            const x3d_flat = radius * Math.cos(angle);
            const y3d_flat = radius * Math.sin(angle);
            const z3d_flat = 0;
            
            // Apply rotation around the X-axis to tilt the circle upwards
            const x3d_tilted = x3d_flat;
            const y3d_tilted = y3d_flat * Math.cos(tiltAngleRad) - z3d_flat * Math.sin(tiltAngleRad);
            
            // Project onto the 2D canvas (Orthographic projection)
            const canvasX = center[0] + x3d_tilted;
            const canvasY = center[1] - y3d_tilted; // Subtract because canvas Y increases downwards
            
            // Draw line segment
            if (firstPoint) {
                ctx.moveTo(canvasX, canvasY);
                firstPoint = false;
            } else {
                ctx.lineTo(canvasX, canvasY);
            }
        }
        
        // Ensure the final exact end point is drawn
        const finalAngle = endAngleRad;
        const x3d_flat_final = radius * Math.cos(finalAngle);
        const y3d_flat_final = radius * Math.sin(finalAngle);
        const x3d_tilted_final = x3d_flat_final;
        const y3d_tilted_final = y3d_flat_final * Math.cos(tiltAngleRad);
        const canvasX_final = center[0] + x3d_tilted_final;
        const canvasY_final = center[1] - y3d_tilted_final;
        
        // Only draw if the loop didn't already place a point very close to the end
        if (!firstPoint) {
            ctx.lineTo(canvasX_final, canvasY_final);
        } else {
            // If start=end or segment is tiny, draw a single point
            ctx.moveTo(canvasX_final, canvasY_final);
            // Draw a small circle for zero-length segments
            ctx.arc(canvasX_final, canvasY_final, strokeWidth / 2, 0, 2 * Math.PI);
            ctx.fillStyle = color;
            ctx.fill();
            ctx.restore();
            return;
        }
        
        // Complete the drawing
        ctx.stroke();
        
        // Restore the context
        ctx.restore();
    },

    /**
     * Get point on a tilted circle at a specific angle
     * @param center - Center point of the circle
     * @param radius - Radius of the circle
     * @param tiltAngle - Angle to tilt the circle in degrees
     * @param angle - Angle in degrees
     * @returns Point coordinates [x, y]
     */
    getPointOnTiltedCircle: (
        center: [number, number],
        radius: number,
        tiltAngle: number,
        angle: number
    ): [number, number] => {
        // Convert angles to radians
        const tiltAngleRad = tiltAngle * Math.PI / 180;
        const angleRad = angle * Math.PI / 180;
        
        // Calculate 3D coordinates of a point on a flat circle
        const x3d_flat = radius * Math.cos(angleRad);
        const y3d_flat = radius * Math.sin(angleRad);
        const z3d_flat = 0;
        
        // Apply rotation to tilt the circle
        const x3d_tilted = x3d_flat;
        const y3d_tilted = y3d_flat * Math.cos(tiltAngleRad) - z3d_flat * Math.sin(tiltAngleRad);
        
        // Project onto the 2D canvas
        const canvasX = center[0] + x3d_tilted;
        const canvasY = center[1] - y3d_tilted;
        
        return [canvasX, canvasY];
    },

    /**
     * Draw a handle at the specified position
     */
    drawHandle: (ctx: CanvasRenderingContext2D, position: [number, number], radius: number, color: string, isDragging: boolean): void => {
        // Draw handle circle
        ctx.beginPath();
        ctx.arc(position[0], position[1], radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        
        // Draw visual indicator if dragging
        if (isDragging) {
            ctx.beginPath();
            ctx.arc(position[0], position[1], radius * 1.3, 0, Math.PI * 2);
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.globalAlpha = 0.5;
            ctx.stroke();
            ctx.globalAlpha = 1.0;
        }
    },
    
    /**
     * Draw text at the specified position
     */
    drawText: (ctx: CanvasRenderingContext2D, text: string, position: [number, number], color: string, fontSize: number = 14): void => {
        ctx.fillStyle = color;
        ctx.font = `${fontSize}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, position[0], position[1]);
    }
};

// ===== AXIS DRAWER CLASS =====

/**
 * Class representing a single axis with a draggable handle
 */
export interface LinearAxisParams {
    type: 'linear';
    start: [number, number];
    end: [number, number];
}

export interface ArcAxisParams {
    type: 'arc';
    center: [number, number];
    radiusH: number;
    radiusV: number;
    startAngle: number;
    endAngle: number;
    rotation: number;
}

/**
 * Parameters for a tilted circle axis
 */
export interface TiltedCircleAxisParams {
    type: 'tiltedCircle';
    center: [number, number];
    radius: number;
    tiltAngle: number;
    startAngle: number;
    endAngle: number;
}

export type AxisParams = LinearAxisParams | ArcAxisParams | TiltedCircleAxisParams;

export class AxisDrawer {
    name: string;
    label: string;
    color: string;
    axisParams: AxisParams;
    handleConfig: HandleConfig;
    handleState: HandleState;
    length: number = 0; // Initialize with default value to fix TypeScript error
    onChange?: (event: AxisChangeEvent) => void;
    
    constructor(
        name: string,
        label: string,
        color: string,
        axisParams: AxisParams,
        handleConfig: HandleConfig,
        onChange?: (event: AxisChangeEvent) => void
    ) {
        this.name = name;
        this.label = label;
        this.color = color;
        this.axisParams = axisParams;
        this.handleConfig = handleConfig;
        this.onChange = onChange;
        
        // Calculate length based on axis type
        if (axisParams.type === 'linear') {
            this.length = VectorUtils.distance(axisParams.start, axisParams.end);
        } else if (axisParams.type === 'arc') {
            // For arc axes, length is the arc length
            const arcLength = Math.abs(axisParams.endAngle - axisParams.startAngle) / 360 * 
                             2 * Math.PI * Math.max(axisParams.radiusH, axisParams.radiusV);
            this.length = arcLength;
        } else if (axisParams.type === 'tiltedCircle') {
            // For tilted circle axes, length is the arc length
            const arcLength = Math.abs(axisParams.endAngle - axisParams.startAngle) / 360 * 
                             2 * Math.PI * axisParams.radius;
            this.length = arcLength;
        }
        
        // Initialize handle state
        this.handleState = {
            currentPosition: handleConfig.relPosition,
            isDragging: false,
            animating: false,
            animationStartTime: 0,
            animationStartPosition: 0
        };
    }
    
    /**
     * Get current handle position as [x, y] coordinates
     */
    getHandlePosition(): [number, number] {
        if (this.axisParams.type === 'linear') {
            // For linear axes, interpolate between start and end points
            return VectorUtils.pointAtPosition(
                this.axisParams.start, 
                this.axisParams.end, 
                (this.handleState.currentPosition + 1) / 2 // Convert from -1...1 to 0...1
            );
        } else if (this.axisParams.type === 'arc') {
            // For arc axes, calculate point on the elliptical arc
            const arcParams = this.axisParams as ArcAxisParams;
            const { center, radiusH, radiusV, startAngle, endAngle, rotation } = arcParams;
            
            // Map the current position (-1 to 1) to an angle between startAngle and endAngle
            const t = (this.handleState.currentPosition + 1) / 2; // Convert from -1...1 to 0...1
            const angle = startAngle + t * (endAngle - startAngle);
            
            return DrawingUtils.getPointOnEllipticalArc(center, radiusH, radiusV, angle, rotation);
        } else if (this.axisParams.type === 'tiltedCircle') {
            // For tilted circle axes, calculate point on tilted circle
            const tiltedParams = this.axisParams as TiltedCircleAxisParams;
            const { center, radius, tiltAngle, startAngle, endAngle } = tiltedParams;
            
            // Map position (-1 to 1) to angle range
            const t = (this.handleState.currentPosition + 1) / 2; // Convert from -1...1 to 0...1
            const angle = startAngle + t * (endAngle - startAngle);
            
            return DrawingUtils.getPointOnTiltedCircle(center, radius, tiltAngle, angle);
        }
        
        // Fallback (should never reach here)
        return [0, 0];
    }
    
    /**
     * Check if a point is near the handle
     */
    isPointNearHandle(point: [number, number]): boolean {
        const handlePos = this.getHandlePosition();
        const distance = VectorUtils.distance(point, handlePos);
        return distance <= this.handleConfig.radius * 1.5; // Use slightly larger hit area
    }
    
    /**
     * Update handle position based on mouse/touch position
     */
    updateHandleFromPoint(point: [number, number]): void {
        // Calculate new position based on axis type
        let newPosition: number;
        
        if (this.axisParams.type === 'linear') {
            // Project the point onto the axis line
            newPosition = VectorUtils.projectPointOnLine(
                this.axisParams.start, 
                this.axisParams.end, 
                point
            );
        } else if (this.axisParams.type === 'arc') {
            // For arc axes, find the closest point on the arc
            const arcParams = this.axisParams as ArcAxisParams;
            const { center, radiusH, radiusV, startAngle, endAngle, rotation } = arcParams;
            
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
            newPosition = t * 2 - 1; // Convert from 0...1 to -1...1
        } else if (this.axisParams.type === 'tiltedCircle') {
            // For tilted circle axes, find the closest point on the tilted circle
            const tiltedParams = this.axisParams as TiltedCircleAxisParams;
            const { center, radius, tiltAngle, startAngle, endAngle } = tiltedParams;
            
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
            newPosition = t * 2 - 1; // Convert from 0...1 to -1...1
        } else {
            // Fallback (should never reach here)
            newPosition = 0;
        }
        
        const oldPosition = this.handleState.currentPosition;
        this.handleState.currentPosition = newPosition;
        
        if (this.handleState.isDragging) {
            // When dragging, update the current position
            // (No target position needed since we don't animate)
            
            // Emit change event if position changed
            if (oldPosition !== newPosition && this.onChange) {
                this.onChange({
                    axisName: this.name,
                    value: newPosition
                });
            }
        }
    }
    
    /**
     * Start dragging the handle
     */
    startDragging(): void {
        this.handleState.isDragging = true;
    }
    
    /**
     * Stop dragging and animate the handle back to origin
     */
    stopDragging(): void {
        this.handleState.isDragging = false;
        
        // Start animation to return to origin
        this.handleState.animating = true;
        this.handleState.animationStartTime = performance.now();
        this.handleState.animationStartPosition = this.handleState.currentPosition;
    }
    
    /**
     * Update animation to smoothly return handle to origin
     */
    updateAnimation(timestamp: number): void {
        // Only update if we're animating and not dragging
        if (!this.handleState.animating || this.handleState.isDragging) return;
        
        // Calculate animation progress
        const elapsed = timestamp - this.handleState.animationStartTime;
        const duration = this.handleConfig.animationDuration || 300; // Default 300ms if not specified
        const progress = Math.min(elapsed / duration, 1);
        
        // Calculate new position with easing
        const startPos = this.handleState.animationStartPosition;
        const endPos = this.handleConfig.relPosition; // Target is the origin
        this.handleState.currentPosition = AnimationUtils.calculateAnimationPosition(
            startPos, endPos, progress
        );
        
        // Check if animation is complete
        if (progress >= 1) {
            this.handleState.animating = false;
            this.handleState.currentPosition = endPos; // Ensure we end exactly at the target
        }
        
        // Emit change event
        if (this.onChange) {
            this.onChange({
                axisName: this.name,
                value: this.handleState.currentPosition
            });
        }
    }
    
    /**
     * Draw the axis and handle
     */
    draw(ctx: CanvasRenderingContext2D): void {
        if (!ctx) return;
        
        if (this.axisParams.type === 'linear') {
            // Draw linear axis
            const { start, end } = this.axisParams;
            
            // Calculate middle point of the axis
            const midPoint: [number, number] = [
                (start[0] + end[0]) / 2,
                (start[1] + end[1]) / 2
            ];
            
            // Draw base axis line
            DrawingUtils.drawAxisLine(ctx, start, end, '#d1d5db', this.handleConfig.strokeWidth);
            
            // Draw center marker
            ctx.beginPath();
            ctx.arc(midPoint[0], midPoint[1], 2, 0, Math.PI * 2);
            ctx.fillStyle = '#d1d5db';
            ctx.fill();
            
            // Draw colored part of axis
            const handlePos = this.getHandlePosition();
            
            // If handle is to the right/positive side of the middle
            if (this.handleState.currentPosition >= 0) {
                DrawingUtils.drawAxisLine(ctx, midPoint, handlePos, this.color, this.handleConfig.strokeWidth);
            } else {
                // If handle is to the left/negative side of the middle
                DrawingUtils.drawAxisLine(ctx, handlePos, midPoint, this.color, this.handleConfig.strokeWidth);
            }
        } else if (this.axisParams.type === 'arc') {
            // Draw arc axis
            const arcParams = this.axisParams as ArcAxisParams;
            const { center, radiusH, radiusV, startAngle, endAngle, rotation } = arcParams;
            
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
            const handlePos = this.getHandlePosition();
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
        } else if (this.axisParams.type === 'tiltedCircle') {
            // Draw tilted circle axis
            const tiltedParams = this.axisParams as TiltedCircleAxisParams;
            const { center, radius, tiltAngle, startAngle, endAngle } = tiltedParams;
            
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
            const handlePos = this.getHandlePosition();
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
        }
        
        // Draw handle
        const handlePos = this.getHandlePosition();
        DrawingUtils.drawHandle(ctx, handlePos, this.handleConfig.radius, this.color, this.handleState.isDragging);
        
        // Draw label
        let labelPos: [number, number];
        if (this.axisParams.type === 'linear') {
            const { start, end } = this.axisParams;
            labelPos = VectorUtils.pointAtPosition(start, end, 1.05);
        } else {
            const { center, radiusH, radiusV, endAngle, rotation } = this.axisParams;
            // Position label at the end of the arc
            labelPos = DrawingUtils.getPointOnEllipticalArc(
                center, radiusH * 1.1, radiusV * 1.1, endAngle, rotation
            );
        }
        DrawingUtils.drawText(ctx, this.label, labelPos, this.color);
        
        // Draw value (optional)
        const valueText = this.handleState.currentPosition.toFixed(2);
        let valuePos: [number, number];
        if (this.axisParams.type === 'linear') {
            const { start, end } = this.axisParams;
            valuePos = VectorUtils.pointAtPosition(start, end, -0.1);
        } else {
            const { center, radiusH, radiusV, startAngle, rotation } = this.axisParams;
            // Position value at the start of the arc
            valuePos = DrawingUtils.getPointOnEllipticalArc(
                center, radiusH * 0.8, radiusV * 0.8, startAngle, rotation
            );
        }
        DrawingUtils.drawText(ctx, valueText, valuePos, this.color, 12);
    }
    
    /**
     * Get the current value (0-1)
     */
    getValue(): number {
        return this.handleState.currentPosition;
    }
    
    /**
     * Set the current value (-1 to 1)
     */
    setValue(value: number): void {
        const clampedValue = Math.max(-1, Math.min(1, value));
        this.handleState.currentPosition = clampedValue;
    }
}

// ===== AXES MANAGER CLASS =====

/**
 * Manager class to handle multiple axes
 */
export class AxesManager {
    axes: AxisDrawer[] = [];
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    activeAxisIndex: number = -1;
    animationFrameId: number | null = null;
    onChange?: (event: AxisChangeEvent) => void;
    
    constructor(canvas: HTMLCanvasElement, onChange?: (event: AxisChangeEvent) => void) {
        this.canvas = canvas;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Could not get canvas context');
        this.ctx = ctx;
        this.onChange = onChange;
        
        // Set initial cursor style
        this.canvas.style.cursor = 'grab';
    }
    
    /**
     * Initialize event listeners
     */
    initEventListeners(): void {
        // Set up event listeners
        this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
        this.canvas.addEventListener('touchstart', this.handleMouseDown.bind(this), { passive: false });
        window.addEventListener('mousemove', this.handleMouseMove.bind(this));
        window.addEventListener('touchmove', this.handleMouseMove.bind(this), { passive: false });
        window.addEventListener('mouseup', this.handleMouseUp.bind(this));
        window.addEventListener('touchend', this.handleMouseUp.bind(this));
    }
    
    /**
     * Add an axis to the manager
     */
    addAxis(axis: AxisDrawer): void {
        // If we provide an onChange handler to the manager, override the axis onChange
        if (this.onChange) {
            axis.onChange = this.onChange;
        }
        this.axes.push(axis);
    }
    
    /**
     * Get canvas coordinates from mouse/touch event
     */
    getCanvasCoordinates(event: MouseEvent | TouchEvent): [number, number] {
        const rect = this.canvas.getBoundingClientRect();
        let clientX, clientY;
        
        if ('touches' in event) {
            clientX = event.touches[0].clientX;
            clientY = event.touches[0].clientY;
        } else {
            clientX = event.clientX;
            clientY = event.clientY;
        }
        
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        return [
            (clientX - rect.left) * scaleX,
            (clientY - rect.top) * scaleY
        ];
    }
    
    // ===== EVENT HANDLERS =====
    
    /**
     * Handle mouse down event
     */
    handleMouseDown(event: MouseEvent | TouchEvent): void {
        const pos = this.getCanvasCoordinates(event);
        this.activeAxisIndex = -1;
        
        // Check which axis handle was clicked (iterate backwards for Z-order)
        for (let i = this.axes.length - 1; i >= 0; i--) {
            if (this.axes[i].isPointNearHandle(pos)) {
                this.activeAxisIndex = i;
                this.axes[i].startDragging();
                this.canvas.style.cursor = 'grabbing';
                break;
            }
        }
        
        if (this.activeAxisIndex !== -1) {
            event.preventDefault();
            this.draw(); // Redraw immediately for visual feedback
        }
    }
    
    /**
     * Handle mouse move event
     */
    handleMouseMove(event: MouseEvent | TouchEvent): void {
        if (this.activeAxisIndex === -1) return;
        
        event.preventDefault();
        const pos = this.getCanvasCoordinates(event);
        const activeAxis = this.axes[this.activeAxisIndex];
        
        activeAxis.updateHandleFromPoint(pos);
        this.draw();
    }
    
    /**
     * Handle mouse up event
     */
    handleMouseUp(): void {
        if (this.activeAxisIndex !== -1) {
            this.axes[this.activeAxisIndex].stopDragging();
            this.activeAxisIndex = -1;
            this.canvas.style.cursor = 'grab';
        }
    }
    
    // ===== ANIMATION =====
    
    /**
     * Start animation loop for elastic movement
     */
    startAnimationLoop(): void {
        const animate = (timestamp: number) => {
            // Update animations for all axes
            this.axes.forEach(axis => {
                axis.updateAnimation(timestamp);
            });
            
            // Redraw when dragging or any axis is animating
            const needsRedraw = this.activeAxisIndex !== -1 || 
                this.axes.some(axis => axis.handleState.animating);
            
            if (needsRedraw || this.activeAxisIndex !== -1) {
                this.draw();
            }
            
            this.animationFrameId = requestAnimationFrame(animate);
        };
        
        this.animationFrameId = requestAnimationFrame(animate);
    }
    
    /**
     * Stop animation loop
     */
    stopAnimationLoop(): void {
        if (this.animationFrameId !== null) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    }
    
    /**
     * Draw all axes
     */
    draw(): void {
        if (!this.ctx) return;
        
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw each axis
        this.axes.forEach(axis => {
            axis.draw(this.ctx);
        });
    }
    
    /**
     * Initialize the manager
     */
    initialize(): void {
        this.initEventListeners();
        this.startAnimationLoop();
        this.draw();
    }
    
    /**
     * Clean up event listeners and animation
     */
    destroy(): void {
        this.canvas.removeEventListener('mousedown', this.handleMouseDown.bind(this));
        this.canvas.removeEventListener('touchstart', this.handleMouseDown.bind(this));
        window.removeEventListener('mousemove', this.handleMouseMove.bind(this));
        window.removeEventListener('touchmove', this.handleMouseMove.bind(this));
        window.removeEventListener('mouseup', this.handleMouseUp.bind(this));
        window.removeEventListener('touchend', this.handleMouseUp.bind(this));
        
        this.stopAnimationLoop();
    }
}