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
    rotation?: number; // Screen-space in-plane rotation in degrees (default 0)
    labelPosition?: [number, number]; // Optional explicit label coordinates
    labelOffset?: [number, number]; // Optional [dx, dy] offset applied to default label position
}

/**
 * Parameters for a 3D projected circular arc axis (RX, RY, RZ)
 */
export interface Projected3DArcAxisParams {
    type: 'projected3DArc';
    center3D: [number, number, number];
    normalAxis: 'x' | 'y' | 'z';
    radius: number;
    startAngle: number;
    endAngle: number;
    tiltAngle?: number;
    canvasCenter?: [number, number];
    labelPosition?: [number, number];
    labelOffset?: [number, number]; // Optional [dx, dy] offset applied to default label position
    isZUp?: boolean; // When true, +Z is projected upwards (SerialDH); otherwise downwards (Delta)
}

/**
 * Union type of all axis parameter types
 */
export type AxisParams = LinearAxisParams | ArcAxisParams | TiltedCircleAxisParams | Projected3DArcAxisParams;

