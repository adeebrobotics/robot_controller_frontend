import type { RobotParts, PartModel } from '../interfaces/robot_parts';
import { getModelPartUrl } from '../parts/asset_loader';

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

export interface DeltaPartsOptions {
    useDraco?: boolean;
}

/**
 * Creates parts configuration for a Delta robot dynamically based on its model name.
 */
export function createDeltaParts(
    modelName: string = 'Adeeb-D1000Z',
    options: DeltaPartsOptions = {}
): RobotParts & { models: Record<DeltaPartName, PartModel | undefined> } {
    const useDraco = options.useDraco;
    const modelPaths = {
        BASE: getModelPartUrl(modelName, 'upper_plate', useDraco),
        PLATFORM: getModelPartUrl(modelName, 'lower_plate', useDraco),
        UPPER_ARM: getModelPartUrl(modelName, 'upper_arm', useDraco),
        LOWER_ARM: getModelPartUrl(modelName, 'lower_rod', useDraco),
        UPPER_RZ: getModelPartUrl(modelName, 'upper_rz', useDraco),
        LOWER_RZ: getModelPartUrl(modelName, 'lower_rz', useDraco)
    };

    return {
        partsId: `Delta_${modelName}`,

        models: {
            // Base/static parts
            base: {
                path: modelPaths.BASE,
                scale: [1, 1, 1]
            },
            platform: {
                path: modelPaths.PLATFORM,
                scale: [1, 1, 1]
            },

            // Moving parts
            upperArm1: {
                path: modelPaths.UPPER_ARM,
                scale: [1, 1, 1]
            },
            upperArm2: {
                path: modelPaths.UPPER_ARM,
                scale: [1, 1, 1]
            },
            upperArm3: {
                path: modelPaths.UPPER_ARM,
                scale: [1, 1, 1]
            },

            lowerArm1a: {
                path: modelPaths.LOWER_ARM,
                scale: [1, 1, 1]
            },
            lowerArm1b: {
                path: modelPaths.LOWER_ARM,
                scale: [1, 1, 1]
            },
            lowerArm2a: {
                path: modelPaths.LOWER_ARM,
                scale: [1, 1, 1]
            },
            lowerArm2b: {
                path: modelPaths.LOWER_ARM,
                scale: [1, 1, 1]
            },
            lowerArm3a: {
                path: modelPaths.LOWER_ARM,
                scale: [1, 1, 1]
            },
            lowerArm3b: {
                path: modelPaths.LOWER_ARM,
                scale: [1, 1, 1]
            },

            // Optional Z-axis rotation parts
            upperRz: {
                path: modelPaths.UPPER_RZ,
                scale: [1, 1, 1]
            },
            lowerRz: {
                path: modelPaths.LOWER_RZ,
                scale: [1, 1, 1]
            }
        }
    };
}

/**
 * Default parts configuration for backward compatibility
 */
export const DeltaParts = createDeltaParts('Adeeb-D1000Z', { useDraco: true });
