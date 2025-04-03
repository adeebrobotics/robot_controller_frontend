const AXIS_ANGLES = { 'x': 155, 'y': 25, 'z': -90 };

// Track handle positions and states
export interface AxisHandleState {
    axis: 'x' | 'y' | 'z';
    position: number; // 0 to 1 representing position along the axis
    isDragging: boolean;
}

// Function to check if a point is inside a circle
export function isPointInCircle(x: number, y: number, cx: number, cy: number, radius: number): boolean {
    const dx = x - cx;
    const dy = y - cy;
    return dx * dx + dy * dy <= radius * radius;
}

// Calculate handle position based on axis and position value (-1 to 1)
export function calculateHandlePosition(origin: number[], angle: number, length: number, position: number): [number, number] {
    // Convert angle from degrees to radians
    const radians = angle * (Math.PI / 180);
    
    // Map position from -1 to 1 to -length to length
    const mappedPosition = position  * length;
    
    // Calculate position along the axis
    const x = origin[0] + mappedPosition * Math.cos(radians);
    const y = origin[1] + mappedPosition * Math.sin(radians);
    
    return [x, y];
}

// Calculate position value (0-1) based on mouse position and axis
export function calculatePositionFromMouse(origin: number[], angle: number, length: number, mouseX: number, mouseY: number): number {
    // Convert angle from degrees to radians
    const radians = angle * (Math.PI / 180);
    
    // Vector from origin to mouse
    const dx = mouseX - origin[0];
    const dy = mouseY - origin[1];
    
    // Project mouse position onto the axis
    const projection = dx * Math.cos(radians) + dy * Math.sin(radians);
    
    // Normalize to -1 to 1 range, clamped
    const position = Math.max(-1, Math.min(1, (projection / length + 1) / 2));
    
    return position;
}

/**
     * Draws an arrow with an arrowhead at the end
     * @param startX - Starting X coordinate
     * @param startY - Starting Y coordinate
     * @param angle - Angle of the arrow in degrees
     * @param color - Color of the arrow
     */
export function drawArrow(ctx: CanvasRenderingContext2D, startX: number = 0,
    startY: number = 0,
    angle: number = 0,
    length: number = 100,
    color: string = 'black',
    text: string = '',
    arrowSize: number = 10) {
    if (!ctx) return;

    // Convert angle from degrees to radians
    const radians = angle * (Math.PI / 180);

    // Calculate end coordinates using the angle
    const endX = startX + length * Math.cos(radians);
    const endY = startY + length * Math.sin(radians);
    // Calculate the backward end coords
    const backEndX = startX - length * Math.cos(radians);
    const backEndY = startY - length * Math.sin(radians);

    // Set line style
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;

    // Draw the main line, start from the negative side,
    ctx.beginPath();
    // The stroke on the negative side is dashed,
    ctx.setLineDash([5, 5]);
    ctx.moveTo(backEndX, backEndY);
    ctx.lineTo(startX, startY);
    ctx.stroke();

    // Now draw the solid line
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Draw the arrowhead
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(
    endX - arrowSize * Math.cos(radians - Math.PI / 6),
    endY - arrowSize * Math.sin(radians - Math.PI / 6)
    );
    ctx.lineTo(
    endX - arrowSize * Math.cos(radians + Math.PI / 6),
    endY - arrowSize * Math.sin(radians + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();

    // Draw text
    ctx.fillStyle = color;
    ctx.font = '18px Arial';
    ctx.textAlign = 'center';

    const txtEndX = endX + arrowSize * 1.5;
    const txtEndY = endY + arrowSize * 1.5;
    ctx.fillText(text, txtEndX, txtEndY);
}

export function drawAxisHandle(
    ctx: CanvasRenderingContext2D, 
    origin: number[], 
    angle: number,
    position: number = 0.2, // Default to offset center position (-1 to 1 range)
    radius: number = 10, 
    color: string = 'red') {
    
    // Calculate handle position based on the position value (-1 to 1)
    const [handleX, handleY] = calculateHandlePosition(origin, angle, 100, position);
    
    // Draw a circle
    ctx.beginPath();
    ctx.arc(handleX, handleY, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.closePath();
}

export function drawAxis(
    ctx: CanvasRenderingContext2D, 
    origin: number[], 
    length: number, 
    axis: 'x' | 'y' | 'z', 
    position: number = 0.2 // Default to + offset center position (-1 to 1 range)
) {
    const color = axis === 'x' ? 'red' : axis === 'y' ? 'green' : 'blue';
    const angle = AXIS_ANGLES[axis];
    const axisTxt = axis === 'x' ? 'x' : axis === 'y' ? 'y' : '-z';
    
    // Draw the axis arrow
    drawArrow(ctx, origin[0], origin[1], angle, length, color, axisTxt);
    
    // Draw the handle at the specified position
    drawAxisHandle(ctx, origin, angle, position, 7, color);
    
    return { 
        angle, 
        color, 
        // Return the handle position for hit testing
        handlePosition: calculateHandlePosition(origin, angle, length, position)
    };
}
