/**
 * Drawing utilities for rendering axes and handles
 */
export const DrawingUtils = {
    /**
     * Draw an axis line
     */
    drawAxisLine: (ctx: CanvasRenderingContext2D, start: [number, number], end: [number, number], color: string, strokeWidth: number, isDashed: boolean = false): void => {
        ctx.beginPath();
        ctx.moveTo(start[0], start[1]);
        ctx.lineTo(end[0], end[1]);
        ctx.strokeStyle = color;
        ctx.lineWidth = strokeWidth;
        ctx.lineCap = 'round';
        
        if (isDashed) {
            ctx.setLineDash([5, 3]); // Set dashed line pattern [dash length, gap length]
        } else {
            ctx.setLineDash([]); // Reset to solid line
        }
        
        ctx.stroke();
        ctx.setLineDash([]); // Reset dash pattern after drawing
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
     * @param isDashed - Whether to draw a dashed line
     */
    drawAxisArc: (ctx: CanvasRenderingContext2D,
                  center: [number, number],
                  rh: number, // horizontal radius
                  rv: number, // vertical radius
                  startAngle: number, // Start angle in degrees
                  endAngle: number, // End angle in degrees
                  rotation: number, // Rotation of the arc, in degrees
                  color: string,
                  strokeWidth: number,
                  isDashed: boolean = false): void => {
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
        
        if (isDashed) {
            ctx.setLineDash([5, 3]); // Set dashed line pattern [dash length, gap length]
        } else {
            ctx.setLineDash([]); // Reset to solid line
        }
        
        // Draw the path
        ctx.stroke();
        ctx.setLineDash([]); // Reset dash pattern after drawing
        
        // Restore the context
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
        
        // Calculate point on ellipse without rotation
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
     * @param isDashed - Whether to draw a dashed line
     * @param alpha - Optional alpha transparency (0-1)
     */
    drawTiltedCircleSegment: (
        ctx: CanvasRenderingContext2D,
        center: [number, number],
        radius: number,
        tiltAngle: number, // Tilt angle in degrees
        startAngle: number, // Start angle in degrees
        endAngle: number, // End angle in degrees
        color: string,
        strokeWidth: number,
        isDashed: boolean = false,
        alpha: number = 1.0
    ): void => {
        // Save the current context state
        ctx.save();
        
        // Convert angles to radians and mirror the angles about x-axis (Z is downward)
        const tiltAngleRad = (tiltAngle) * Math.PI / 180;
        const startAngleRad = (startAngle) * Math.PI / 180;
        const endAngleRad = (endAngle) * Math.PI / 180;
        
        // Set drawing style
        ctx.strokeStyle = color;
        ctx.lineWidth = strokeWidth;
        ctx.lineCap = 'round';
        ctx.globalAlpha = alpha;
        
        if (isDashed) {
            ctx.setLineDash([5, 3]); // Set dashed line pattern [dash length, gap length]
        } else {
            ctx.setLineDash([]); // Reset to solid line
        }
        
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
        ctx.setLineDash([]); // Reset dash pattern after drawing
        ctx.globalAlpha = 1.0; // Reset alpha
        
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
        // TODO: update/refac and draw an arrow/double arrow when the handle is being dragged.

        ctx.beginPath();
        ctx.arc(position[0], position[1], radius, 0, Math.PI * 2);
        
        // Fill style
        ctx.fillStyle = isDragging ? color : '#ffffff';
        ctx.fill();
        
        // Stroke style
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
    },

    /**
     * Draw text at the specified position
     */
    drawText: (ctx: CanvasRenderingContext2D, text: string, position: [number, number], color: string, fontSize: number = 14): void => {
        ctx.font = `${fontSize}px sans-serif`;
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, position[0], position[1]);
    },

    /**
     * Draw an arrow head at the end of an axis
     */
    drawArrowHead: (ctx: CanvasRenderingContext2D, point: [number, number], direction: [number, number], color: string, size: number = 10): void => {
        // Normalize the direction vector
        const length = Math.sqrt(direction[0] * direction[0] + direction[1] * direction[1]);
        if (length === 0) return;
        
        const normalized: [number, number] = [direction[0] / length, direction[1] / length];
        
        // Calculate perpendicular vector
        const perpendicular: [number, number] = [-normalized[1], normalized[0]];
        
        // Calculate arrow points
        const arrowPoint1: [number, number] = [
            point[0] - normalized[0] * size + perpendicular[0] * size * 0.5,
            point[1] - normalized[1] * size + perpendicular[1] * size * 0.5
        ];
        
        const arrowPoint2: [number, number] = [
            point[0] - normalized[0] * size - perpendicular[0] * size * 0.5,
            point[1] - normalized[1] * size - perpendicular[1] * size * 0.5
        ];
        
        // Draw the arrow head
        ctx.beginPath();
        ctx.moveTo(point[0], point[1]);
        ctx.lineTo(arrowPoint1[0], arrowPoint1[1]);
        ctx.lineTo(arrowPoint2[0], arrowPoint2[1]);
        ctx.closePath();
        
        ctx.fillStyle = color;
        ctx.fill();
    },

    /** Draw double arrow head */
    drawDoubleArrowHead: (ctx: CanvasRenderingContext2D, point: [number, number], direction: [number, number], color: string, size: number = 10): void => {
        const length = Math.sqrt(direction[0] * direction[0] + direction[1] * direction[1]);
        if (length === 0) return;
        
        const normalized: [number, number] = [direction[0] / length, direction[1] / length];
        
        // Calculate perpendicular vector
        const perpendicular: [number, number] = [-normalized[1], normalized[0]];
        
        // Calculate arrow points
        const arrowPoint1: [number, number] = [
            point[0] - normalized[0] * size + perpendicular[0] * size * 0.5,
            point[1] - normalized[1] * size + perpendicular[1] * size * 0.5
        ];
        
        const arrowPoint2: [number, number] = [
            point[0] - normalized[0] * size - perpendicular[0] * size * 0.5,
            point[1] - normalized[1] * size - perpendicular[1] * size * 0.5
        ];
        
        // Draw the arrow head
        ctx.beginPath();
        ctx.moveTo(point[0], point[1]);
        ctx.lineTo(arrowPoint1[0], arrowPoint1[1]);
        ctx.lineTo(arrowPoint2[0], arrowPoint2[1]);
        ctx.closePath();
        
        ctx.fillStyle = color;
        ctx.fill();

        // TODO: sanitize/refac
        const point2: [number, number] = [
            point[0] - normalized[0] * size * 0.8,
            point[1] - normalized[1] * size * 0.8   
        ]
        const arrow2Point1: [number, number] = [
            point2[0] - normalized[0] * size + perpendicular[0] * size * 0.5,
            point2[1] - normalized[1] * size + perpendicular[1] * size * 0.5
        ];
        
        const arrow2Point2: [number, number] = [
            point2[0] - normalized[0] * size - perpendicular[0] * size * 0.5,
            point2[1] - normalized[1] * size - perpendicular[1] * size * 0.5
        ];
        
        // Draw the arrow head
        ctx.beginPath();
        ctx.moveTo(point2[0], point2[1]);
        ctx.lineTo(arrow2Point1[0], arrow2Point1[1]);
        ctx.lineTo(arrow2Point2[0], arrow2Point2[1]);
        ctx.closePath();
        
        ctx.fillStyle = color;
        ctx.fill();
    },

    /**
     * Draw a clickable step marker as a hollow circle
     */
    drawStepMarker: (ctx: CanvasRenderingContext2D, position: [number, number], radius: number, color: string, isClicked: boolean = false): void => {
        ctx.beginPath();
        ctx.arc(position[0], position[1], radius, 0, Math.PI * 2);
        
        if (isClicked) {
            // Solid color when clicked
            ctx.fillStyle = color;
            ctx.fill();
        } else {
            // Hollow with border when not clicked
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.stroke();
            
            // Optional: add a white background to make it clear it's hollow
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    },
};
