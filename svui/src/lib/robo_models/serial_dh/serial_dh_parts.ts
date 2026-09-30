import type { PartModel, RobotParts } from '../interfaces/robot_parts';
import { getModelPartUrl } from '../parts/asset_loader';

/**
 * Valid part names for Serial DH robot links
 */
export type SerialDHPartName = 
    | 'base'
    | 'link1'
    | 'link2'
    | 'link3'
    | 'link4'
    | 'link5'
    | 'link6'
    | 'link7';

export interface SerialDHPartsOptions {
    useDraco?: boolean;
}

/**
 * Creates parts configuration for a Serial DH robot dynamically based on model name and joint count.
 */
export function createSerialDHParts(
    modelName: string = 'KUKA-LBR-iiwa-14-R820',
    jointCount: number = 7,
    options: SerialDHPartsOptions = { useDraco: true }
): RobotParts & { models: Record<string, PartModel | undefined> } {
    const useDraco = options.useDraco ?? true;
    const models: Record<string, PartModel> = {
        base: {
            path: getModelPartUrl(modelName, 'link_0'),
            scale: [1, 1, 1]
        }
    };

    for (let i = 1; i <= jointCount; i++) {
        models[`link${i}`] = {
            path: getModelPartUrl(modelName, `link_${i}`),
            scale: [1, 1, 1]
        };
    }

    return {
        partsId: `SerialDH_${modelName}`,
        models
    };
}

/**
 * Default parts configuration for backward compatibility
 */
export const SerialDHParts = createSerialDHParts('KUKA-LBR-iiwa-14-R820', 7, { useDraco: true });

