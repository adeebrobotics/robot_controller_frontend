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
 * Type definition for ARC1000-specific parameters
 * Includes both base robot parameters and ARC1000-specific ones
 */
export interface ARC1000Params {
    // Base robot parameters
    maxReach: number;
    maxPayload: number;
    dof: number;
    jointLimits: [number, number][];

    // ARC1000-specific parameters
    baseRadius: number;
    baseHeight: number;
    platformRadius: number;
    platformOffset: number;
    motorAngles: number[];      // in radians
    upperArmLength: number;
    lowerArmLength: number;
    lowerArmOffset: number;
    upperArmAnglesX: number[];  // in radians
    jointAngles: number[];
    rzAngle: number;

    // Allow additional properties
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