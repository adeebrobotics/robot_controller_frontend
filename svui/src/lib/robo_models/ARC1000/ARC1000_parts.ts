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
 * Valid part names for the ARC1000 robot
 */
export type ARC1000PartName = 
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
 * Default paths to 3D model files for ARC1000 robot parts
 */
import UpperPlateGltf from '$lib/assets/glb_files/ARC1000/upper_plate.glb?url';
import UpperArmGltf from '$lib/assets/glb_files/ARC1000/upper_arm.glb?url';
import LowerRodGltf from '$lib/assets/glb_files/ARC1000/lower_rod.glb?url';
import LowerPlateGltf from '$lib/assets/glb_files/ARC1000/lower_plate.glb?url';
import UpperRzGltf from '$lib/assets/glb_files/ARC1000/upper_rz.glb?url';
import LowerRzGltf from '$lib/assets/glb_files/ARC1000/lower_rz.glb?url';

const MODEL_PATHS = {
    // BASE: '/models/ARC1000/base.glb',
    // UPPER_ARM: '/models/ARC1000/upper_arm.glb',
    // LOWER_ARM: '/models/ARC1000/lower_arm.glb',
    // PLATFORM: '/models/ARC1000/platform.glb',
    // UPPER_RZ: '/models/ARC1000/upper_rz.glb',
    // LOWER_RZ: '/models/ARC1000/lower_rz.glb'
    BASE: UpperPlateGltf,
    PLATFORM: LowerPlateGltf,
    UPPER_ARM: UpperArmGltf,
    LOWER_ARM: LowerRodGltf,
    UPPER_RZ: UpperRzGltf,
    LOWER_RZ: LowerRzGltf
} as const;

/**
 * Parts configuration for the ARC1000 Delta Robot
 */
export const ARC1000Parts: RobotParts & {
    models: Record<ARC1000PartName, PartModel | undefined>
} = {
    partsId: 'ARC1000_standard',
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

    materials: {
        base: {
            color: '#303030',
            metalness: 0.8,
            roughness: 0.2
        },
        platform: {
            color: '#404040',
            metalness: 0.7,
            roughness: 0.3
        },
        upperArm1: {
            color: '#505050',
            metalness: 0.6,
            roughness: 0.4
        },
        upperArm2: {
            color: '#505050',
            metalness: 0.6,
            roughness: 0.4
        },
        upperArm3: {
            color: '#505050',
            metalness: 0.6,
            roughness: 0.4
        },
        lowerArm1a: {
            color: '#606060',
            metalness: 0.5,
            roughness: 0.5
        },
        lowerArm1b: {
            color: '#606060',
            metalness: 0.5,
            roughness: 0.5
        },
        lowerArm2a: {
            color: '#606060',
            metalness: 0.5,
            roughness: 0.5
        },
        lowerArm2b: {
            color: '#606060',
            metalness: 0.5,
            roughness: 0.5
        },
        lowerArm3a: {
            color: '#606060',
            metalness: 0.5,
            roughness: 0.5
        },
        lowerArm3b: {
            color: '#606060',
            metalness: 0.5,
            roughness: 0.5
        },
        upperRz: {
            color: '#707070',
            metalness: 0.4,
            roughness: 0.6
        },
        lowerRz: {
            color: '#707070',
            metalness: 0.4,
            roughness: 0.6
        }
    }
};

/**
 * Helper function to get the part model configuration
 */
export function getARC1000PartModel(partName: ARC1000PartName): PartModel | undefined {
    return ARC1000Parts.models[partName];
}