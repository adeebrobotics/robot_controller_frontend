import type { RobotConfig } from '../interfaces/robot_config';
import type { DeltaType, Group } from '$lib/types/controller.types';
import * as THREE from 'three';

// Constants from original D1000Z.ts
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
 * Configuration for the Delta Robot
 */
export const DeltaConfig: RobotConfig<DeltaParams> = {
    modelId: 'Adeeb-D1000Z',
    units: 'meters',
    params: {
        maxReach: 1.2,  // Approximate based on arm lengths
        maxPayload: 5,  // kg, placeholder - should be updated with actual value
        dof: 3,         // 3 degrees of freedom for delta robot
        modelParams: {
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
    }
};

/**
 * DeltaParams: Detailed kinematics parameters for calculations
 * Used for: Mathematical calculations, 3D visualization, physics
 *
 * Type definition for Delta-specific parameters
 * Includes both base robot parameters and Delta-specific ones
 */
export interface DeltaParams {
    // Delta-specific parameters - used for delta robot kinematics calculations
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
 * Type guard to check if params are DeltaParams
 */
export function isDeltaParams(params: Record<string, any>): params is DeltaParams {
    const requiredParams = [
        // Delta-specific parameters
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

    return requiredParams.every(param => param in params);
}

/**
 * Convert controller Delta group config (mm/deg) to model Delta params (m/rad).
 * Missing values are filled from DeltaConfig defaults.
 */
export function deltaModelParamsFromDeltaType(delta: DeltaType): DeltaParams {
    const defaults = DeltaConfig.params.modelParams as DeltaParams;
    const toRad = (deg: number) => THREE.MathUtils.degToRad(deg);

    return {
        ...defaults,
        baseRadius: delta.base_radius * 0.001,
        baseHeight: delta.base_offset * 0.001,
        platformRadius: delta.platform_radius * 0.001,
        platformOffset: delta.platform_offset * 0.001,
        motorAngles: delta.motor_angles.map(toRad),
        upperArmLength: delta.upper_arm_length * 0.001,
        lowerArmLength: delta.lower_arm_length * 0.001,
        // The controller Delta config has no lower-arm pair spacing field;
        // keep the model's calibrated spacing instead of reusing the vertical
        // platform offset, which separates the paired rods incorrectly.
        lowerArmOffset: defaults.lowerArmOffset,
        upperArmAnglesX: delta.motor_angles.map(toRad)
    };
}

/**
 * Build a model-ready Delta RobotConfig from a controller Group.
 */
export function deltaRobotConfigFromGroup(group: Group): RobotConfig<DeltaParams> {
    // TODO: FIX: we shouldn't be returning DeltaConfig is the group is not of Delta!
    if (!group.group_type || !('Delta' in group.group_type)) {
        return DeltaConfig;
    }

    const modelParams = deltaModelParamsFromDeltaType(group.group_type.Delta);

    return {
        ...DeltaConfig,
        modelId: group.model_name || DeltaConfig.modelId,
        params: {
            ...DeltaConfig.params,
            modelParams
        }
    };
}
