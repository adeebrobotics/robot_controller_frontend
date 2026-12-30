/**
 * Drawing utilities for rendering axes and handles
 */
import { degreesToRadians } from '$lib/robo_models/interfaces/position-units';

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
        const startRad = degreesToRadians(startAngle);
        const endRad = degreesToRadians(endAngle);
        const rotationRad = degreesToRadians(rotation);
        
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
        const angleRad = degreesToRadians(angle);
        const rotationRad = degreesToRadians(rotation);
        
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
        alpha: number = 1.0,
        rotation: number = 0
    ): void => {
        // Save the current context state
        ctx.save();
        
        // Convert angles to radians and mirror the angles about x-axis (Z is downward)
        const tiltAngleRad = degreesToRadians(tiltAngle);
        const startAngleRad = degreesToRadians(startAngle);
        const endAngleRad = degreesToRadians(endAngle);
        const rotationRad = degreesToRadians(rotation);
        const cosRot = Math.cos(rotationRad);
        const sinRot = Math.sin(rotationRad);
        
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
            const x0 = radius * Math.cos(angle);
            const y0 = -radius * Math.sin(angle) * Math.cos(tiltAngleRad);
            
            const canvasX = center[0] + (x0 * cosRot - y0 * sinRot);
            const canvasY = center[1] + (x0 * sinRot + y0 * cosRot);
            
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
        const x0Final = radius * Math.cos(finalAngle);
        const y0Final = -radius * Math.sin(finalAngle) * Math.cos(tiltAngleRad);
        const canvasX_final = center[0] + (x0Final * cosRot - y0Final * sinRot);
        const canvasY_final = center[1] + (x0Final * sinRot + y0Final * cosRot);
        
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
     * @param rotation - Screen-space in-plane rotation in degrees (optional)
     * @returns Point coordinates [x, y]
     */
    getPointOnTiltedCircle: (
        center: [number, number],
        radius: number,
        tiltAngle: number,
        angle: number,
        rotation: number = 0
    ): [number, number] => {
        // Convert angles to radians
        const tiltAngleRad = degreesToRadians(tiltAngle);
        const angleRad = degreesToRadians(angle);
        const rotationRad = degreesToRadians(rotation);
        
        const x0 = radius * Math.cos(angleRad);
        const y0 = -radius * Math.sin(angleRad) * Math.cos(tiltAngleRad);
        
        const cosRot = Math.cos(rotationRad);
        const sinRot = Math.sin(rotationRad);
        
        const canvasX = center[0] + (x0 * cosRot - y0 * sinRot);
        const canvasY = center[1] + (x0 * sinRot + y0 * cosRot);
        
        return [canvasX, canvasY];
    },

    /**
     * Project a 3D coordinate [X, Y, Z] to 2D canvas screen space using axonometric projection
     */
    project3D: (
        point3D: [number, number, number],
        center2D: [number, number] = [0, 0],
        tiltAngleDeg: number = 15,
        isZUp: boolean = false
    ): [number, number] => {
        const alphaRad = degreesToRadians(tiltAngleDeg);
        const cosAlpha = Math.cos(alphaRad);
        const sinAlpha = Math.sin(alphaRad);
        const [x, y, z] = point3D;
        const zOffset = isZUp ? -z : z;
        return [
            center2D[0] + (x - y) * cosAlpha,
            center2D[1] + (x + y) * sinAlpha + zOffset
        ];
    },

    /**
     * Compute a 2D canvas coordinate for a point on a 3D circle around X, Y, or Z axis
     */
    getPointOn3DArc: (
        normalAxis: 'x' | 'y' | 'z',
        center3D: [number, number, number],
        radius: number,
        angleDeg: number,
        center2D: [number, number] = [0, 0],
        tiltAngleDeg: number = 15,
        isZUp: boolean = false
    ): [number, number] => {
        const rad = degreesToRadians(angleDeg);
        let x = center3D[0];
        let y = center3D[1];
        let z = center3D[2];
        if (normalAxis === 'x') {
            y += radius * Math.cos(rad);
            z += radius * Math.sin(rad);
        } else if (normalAxis === 'y') {
            x += radius * Math.sin(rad);
            z += radius * Math.cos(rad);
        } else {
            x += radius * Math.cos(rad);
            y += radius * Math.sin(rad);
        }
        return DrawingUtils.project3D([x, y, z], center2D, tiltAngleDeg, isZUp);
    },

    /**
     * Compute the normalized 2D canvas tangent vector along increasing angle on a 3D circle
     */
    getTangentOn3DArc: (
        normalAxis: 'x' | 'y' | 'z',
        radius: number,
        angleDeg: number,
        tiltAngleDeg: number = 15,
        isZUp: boolean = false
    ): [number, number] => {
        const rad = degreesToRadians(angleDeg);
        const alphaRad = degreesToRadians(tiltAngleDeg);
        const cosAlpha = Math.cos(alphaRad);
        const sinAlpha = Math.sin(alphaRad);
        let dx = 0, dy = 0, dz = 0;
        if (normalAxis === 'x') {
            dy = -radius * Math.sin(rad);
            dz = radius * Math.cos(rad);
        } else if (normalAxis === 'y') {
            dx = radius * Math.cos(rad);
            dz = -radius * Math.sin(rad);
        } else {
            dx = -radius * Math.sin(rad);
            dy = radius * Math.cos(rad);
        }
        const du = (dx - dy) * cosAlpha;
        const zTerm = isZUp ? -dz : dz;
        const dv = (dx + dy) * sinAlpha + zTerm;
        const len = Math.hypot(du, dv) || 1;
        return [du / len, dv / len];
    },

    /**
     * Draw an arc segment of a 3D circle projected onto the 2D canvas
     */
    draw3DArcSegment: (
        ctx: CanvasRenderingContext2D,
        normalAxis: 'x' | 'y' | 'z',
        center3D: [number, number, number],
        radius: number,
        startAngleDeg: number,
        endAngleDeg: number,
        color: string,
        strokeWidth: number,
        isDashed: boolean = false,
        alpha: number = 1.0,
        center2D: [number, number] = [0, 0],
        tiltAngleDeg: number = 15,
        isZUp: boolean = false
    ): void => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = strokeWidth;
        ctx.lineCap = 'round';
        ctx.globalAlpha = alpha;

        if (isDashed) {
            ctx.setLineDash([5, 3]);
        } else {
            ctx.setLineDash([]);
        }

        ctx.beginPath();
        const stepDeg = 1;
        const span = endAngleDeg - startAngleDeg;
        const numSteps = Math.max(1, Math.ceil(Math.abs(span) / stepDeg));
        const step = span / numSteps;

        const startPt = DrawingUtils.getPointOn3DArc(normalAxis, center3D, radius, startAngleDeg, center2D, tiltAngleDeg, isZUp);
        ctx.moveTo(startPt[0], startPt[1]);

        for (let i = 1; i <= numSteps; i++) {
            const a = startAngleDeg + i * step;
            const pt = DrawingUtils.getPointOn3DArc(normalAxis, center3D, radius, a, center2D, tiltAngleDeg, isZUp);
            ctx.lineTo(pt[0], pt[1]);
        }

        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1.0;
        ctx.restore();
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
