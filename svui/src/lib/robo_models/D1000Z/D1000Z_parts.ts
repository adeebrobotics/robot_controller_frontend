import type { RobotParts } from '../interfaces/robot_parts';

/**
 * Represents a 3D model file (typically GLB/GLTF) for a robot part
 */
export interface PartModel {
    /** Path to the 3D model file relative to the project root */
    path: string;

    /** Initial scale to apply to the model when loading */
    scale?: [number, number, number];

    /** Initial offset to apply to the model when loading */
    offset?: [number, number, number];
}

/**
 * Valid part names for the D1000Z robot
 */
export type D1000ZPartName = 
    | 'base'
    | 'platform'
    | 'upperArm1'
    | 'upperArm2'
    | 'upperArm3'
    | 'lowerArm1a'
    | 'lowerArm1b'
    | 'lowerArm2a'
    | 'lowerArm2b'
    | 'lowerArm3a'
    | 'lowerArm3b'
    | 'upperRz'
    | 'lowerRz';

/**
 * Default paths to 3D model files for D1000Z robot parts
 */
import UpperPlateGltf from '$lib/assets/glb_files/D1000Z/upper_plate.glb?url';
import UpperArmGltf from '$lib/assets/glb_files/D1000Z/upper_arm.glb?url';
import LowerRodGltf from '$lib/assets/glb_files/D1000Z/lower_rod.glb?url';
import LowerPlateGltf from '$lib/assets/glb_files/D1000Z/lower_plate.glb?url';
import UpperRzGltf from '$lib/assets/glb_files/D1000Z/upper_rz.glb?url';
import LowerRzGltf from '$lib/assets/glb_files/D1000Z/lower_rz.glb?url';

const MODEL_PATHS = {
    // BASE: '/models/D1000Z/base.glb',
    // UPPER_ARM: '/models/D1000Z/upper_arm.glb',
    // LOWER_ARM: '/models/D1000Z/lower_arm.glb',
    // PLATFORM: '/models/D1000Z/platform.glb',
    // UPPER_RZ: '/models/D1000Z/upper_rz.glb',
    // LOWER_RZ: '/models/D1000Z/lower_rz.glb'
    BASE: UpperPlateGltf,
    PLATFORM: LowerPlateGltf,
    UPPER_ARM: UpperArmGltf,
    LOWER_ARM: LowerRodGltf,
    UPPER_RZ: UpperRzGltf,
    LOWER_RZ: LowerRzGltf
} as const;

/**
 * Parts configuration for the D1000Z Delta Robot
 */
export const D1000ZParts: RobotParts & {
    models: Record<D1000ZPartName, PartModel | undefined>
} = {
    partsId: 'D1000Z_standard',
    version: '1.0.0',
    
    models: {
        // Base/static parts
        base: {
            path: MODEL_PATHS.BASE,
            scale: [1, 1, 1]
        },
        platform: {
            path: MODEL_PATHS.PLATFORM,
            scale: [1, 1, 1]
        },

        // Moving parts
        upperArm1: {
            path: MODEL_PATHS.UPPER_ARM,
            scale: [1, 1, 1]
        },
        upperArm2: {
            path: MODEL_PATHS.UPPER_ARM,
            scale: [1, 1, 1]
        },
        upperArm3: {
            path: MODEL_PATHS.UPPER_ARM,
            scale: [1, 1, 1]
        },
        
        lowerArm1a: {
            path: MODEL_PATHS.LOWER_ARM,
            scale: [1, 1, 1]
        },
        lowerArm1b: {
            path: MODEL_PATHS.LOWER_ARM,
            scale: [1, 1, 1]
        },
        lowerArm2a: {
            path: MODEL_PATHS.LOWER_ARM,
            scale: [1, 1, 1]
        },
        lowerArm2b: {
            path: MODEL_PATHS.LOWER_ARM,
            scale: [1, 1, 1]
        },
        lowerArm3a: {
            path: MODEL_PATHS.LOWER_ARM,
            scale: [1, 1, 1]
        },
        lowerArm3b: {
            path: MODEL_PATHS.LOWER_ARM,
            scale: [1, 1, 1]
        },

        // Optional Z-axis rotation parts
        upperRz: {
            path: MODEL_PATHS.UPPER_RZ,
            scale: [1, 1, 1]
        },
        lowerRz: {
            path: MODEL_PATHS.LOWER_RZ,
            scale: [1, 1, 1]
        }
    },

};

/**
 * Helper function to get the part model configuration
 */
export function getD1000ZPartModel(partName: D1000ZPartName): PartModel | undefined {
    return D1000ZParts.models[partName];
}