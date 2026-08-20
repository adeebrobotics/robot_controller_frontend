import type { RobotParts, PartModel } from '../interfaces/robot_parts';

/**
 * Valid part names for the Delta robot
 */
export type DeltaPartName =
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
 * Default paths to 3D model files for Delta robot parts
 */
// import UpperPlateGltf from '$lib/assets/glb_files/Adeeb-D1000Z/upper_plate.glb?url';
// import UpperArmGltf from '$lib/assets/glb_files/Adeeb-D1000Z/upper_arm.glb?url';
// import LowerRodGltf from '$lib/assets/glb_files/Adeeb-D1000Z/lower_rod.glb?url';
// import LowerPlateGltf from '$lib/assets/glb_files/Adeeb-D1000Z/lower_plate.glb?url';
// import UpperRzGltf from '$lib/assets/glb_files/Adeeb-D1000Z/upper_rz.glb?url';
// import LowerRzGltf from '$lib/assets/glb_files/Adeeb-D1000Z/lower_rz.glb?url';
import UpperPlateGltf from '$lib/assets/glb_files/Adeeb-D1000Z/upper_plate_draco.glb?url';
import UpperArmGltf from '$lib/assets/glb_files/Adeeb-D1000Z/upper_arm_draco.glb?url';
import LowerRodGltf from '$lib/assets/glb_files/Adeeb-D1000Z/lower_rod_draco.glb?url';
import LowerPlateGltf from '$lib/assets/glb_files/Adeeb-D1000Z/lower_plate_draco.glb?url';
import UpperRzGltf from '$lib/assets/glb_files/Adeeb-D1000Z/upper_rz_draco.glb?url';
import LowerRzGltf from '$lib/assets/glb_files/Adeeb-D1000Z/lower_rz_draco.glb?url';

const MODEL_PATHS = {
    BASE: UpperPlateGltf,
    PLATFORM: LowerPlateGltf,
    UPPER_ARM: UpperArmGltf,
    LOWER_ARM: LowerRodGltf,
    UPPER_RZ: UpperRzGltf,
    LOWER_RZ: LowerRzGltf
} as const;

/**
 * Parts configuration for the Delta Robot
 */
export const DeltaParts: RobotParts & {
    models: Record<DeltaPartName, PartModel | undefined>
} = {
    partsId: 'Delta_standard',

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
