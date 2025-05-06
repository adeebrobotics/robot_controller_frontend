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
        return [
            start[0] + (end[0] - start[0]) * position,
            start[1] + (end[1] - start[1]) * position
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
        
        // Calculate projection ratio (no clamping to allow negative values)
        const ratio = dotProduct / lineLength;
        
        // Convert from 0...1 to -1...1 (assuming midpoint is at 0.5)
        let position = (ratio - 0.5) * 2;
        
        return position;
    },
    
    /**
     * Normalize a vector to unit length
     * @param v - Vector to normalize
     * @returns Normalized vector of unit length
     */
    normalize: (v: [number, number]): [number, number] => {
        const length = Math.sqrt(v[0] * v[0] + v[1] * v[1]);
        if (length === 0) return [0, 0];
        return [v[0] / length, v[1] / length];
    }
};
