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
