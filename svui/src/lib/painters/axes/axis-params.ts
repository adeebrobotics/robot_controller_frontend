/**
 * Parameters for a linear axis
 */
export interface LinearAxisParams {
    type: 'linear';
    start: [number, number];
    end: [number, number];
}

/**
 * Parameters for an arc axis
 */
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

/**
 * Union type of all axis parameter types
 */
export type AxisParams = LinearAxisParams | ArcAxisParams | TiltedCircleAxisParams;
