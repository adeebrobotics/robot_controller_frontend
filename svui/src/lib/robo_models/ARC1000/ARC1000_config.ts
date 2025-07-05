import type { RobotConfig } from '../interfaces/robot_config';
import * as THREE from 'three';

// Constants from original ARC1000.ts
const DEFAULT_BASE_RADIUS = 0.255;
const DEFAULT_BASE_HEIGHT = 0.09;
const DEFAULT_PLTF_RADIUS = 0.076;
const DEFAULT_PLTF_OFFSET = 0.074186;
const DEFAULT_MOTOR_ANGLES = [0, 120, 240];
const DEFAULT_UPPARM_ANGLES_X = [90, 90, 90];
const DEFAULT_UPPARM_LEN = 0.415;
const DEFAULT_LOWARM_LEN = 0.808;
const DEFAULT_LOWARM_OFFSET = 0.0615;
const DEFAULT_JOINT_ANGLES = [0, 0, 0];
const DEFAULT_RZ_ANGLE = 0;

/**
 * RobotConfig: High-level robot metadata and basic parameters
 * Used for: UI display, basic validation, model identification
 * 
 * Configuration for the ARC1000 Delta Robot
 */
export const ARC1000Config: RobotConfig = {
    modelId: 'ARC1000',
    displayName: 'ARC1000 Delta Robot',
    version: '1.0.0',
    units: 'meters',
    params: {
        maxReach: 1.2,  // Approximate based on arm lengths
        maxPayload: 5,  // kg, placeholder - should be updated with actual value
        dof: 3,         // 3 degrees of freedom for delta robot

        // Joint limits in degrees
        jointLimits: [
            [-45, 45],  // Joint 1
            [-45, 45],  // Joint 2
            [-45, 45]   // Joint 3
        ],

        // Delta-specific parameters
        baseRadius: DEFAULT_BASE_RADIUS,
        baseHeight: DEFAULT_BASE_HEIGHT,
        platformRadius: DEFAULT_PLTF_RADIUS,
        platformOffset: DEFAULT_PLTF_OFFSET,
        motorAngles: DEFAULT_MOTOR_ANGLES.map(angle => THREE.MathUtils.degToRad(angle)),
        upperArmLength: DEFAULT_UPPARM_LEN,
        lowerArmLength: DEFAULT_LOWARM_LEN,
        lowerArmOffset: DEFAULT_LOWARM_OFFSET,
        upperArmAnglesX: DEFAULT_UPPARM_ANGLES_X.map(angle => THREE.MathUtils.degToRad(angle)),
        jointAngles: DEFAULT_JOINT_ANGLES,
        rzAngle: DEFAULT_RZ_ANGLE
    }
};

/**
 * ARC1000Params: Detailed kinematics parameters for calculations
 * Used for: Mathematical calculations, 3D visualization, physics
 * 
 * Type definition for ARC1000-specific parameters
 * Includes both base robot parameters and ARC1000-specific ones
 */
export interface ARC1000Params {
    // Base robot parameters - used for general robot operation
    maxReach: number;        // Maximum reach distance in meters
    maxPayload: number;      // Maximum payload capacity in kg
    dof: number;            // Degrees of freedom
    jointLimits: [number, number][];  // Joint angle limits in degrees

    // ARC1000-specific parameters - used for delta robot kinematics calculations
    baseRadius: number;      // Distance from center to motor positions
    baseHeight: number;      // Height of the base plate
    platformRadius: number;  // Radius of the moving platform
    platformOffset: number;  // Z-offset of the platform
    motorAngles: number[];   // Motor positions around base (in radians)
    upperArmLength: number;  // Length of upper arms
    lowerArmLength: number;  // Length of lower arms
    lowerArmOffset: number;  // Offset between paired lower arms
    upperArmAnglesX: number[]; // Initial X-axis angles for upper arms (in radians)
    jointAngles: number[];   // Current joint angles
    rzAngle: number;         // Z-axis rotation angle

    // Allow additional properties for extensibility
    [key: string]: any;
}

/**
 * Type guard to check if params are ARC1000Params
 */
export function isARC1000Params(params: Record<string, any>): params is ARC1000Params {
    const requiredParams = [
        // Base robot parameters
        'maxReach',
        'maxPayload',
        'dof',
        'jointLimits',
        // ARC1000-specific parameters
        'baseRadius',
        'baseHeight',
        'platformRadius',
        'platformOffset',
        'motorAngles',
        'upperArmLength',
        'lowerArmLength',
        'lowerArmOffset',
        'upperArmAnglesX',
        'jointAngles',
        'rzAngle'
    ];
    
    return requiredParams.every(param => param in params) &&
           Array.isArray(params.jointLimits) &&
           params.jointLimits.every((limit: any) => 
               Array.isArray(limit) && 
               limit.length === 2 &&
               typeof limit[0] === 'number' &&
               typeof limit[1] === 'number'
           );
}