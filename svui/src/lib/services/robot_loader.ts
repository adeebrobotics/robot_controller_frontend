import type { RobotModel } from '../robo_models/interfaces/robot_model';
import type { RobotConfig } from '../robo_models/interfaces/robot_config';
import type { Group as ConfigGroup } from '$lib/types/config.types';
import { DeltaRobotModel } from '../robo_models/delta/delta_model';
import { DeltaConfig, deltaRobotConfigFromGroup, type DeltaParams } from '../robo_models/delta/delta_config';
import { SerialDHRobotModel } from '../robo_models/serial_dh/serial_dh_model';
import { serialDhRobotConfigFromGroup, type SerialDHParams } from '../robo_models/serial_dh/serial_dh_config';
import { logger } from '$lib/utils/logger';

import {
    SUPPORTED_ROBOT_TYPES,
    type RobotType,
    isRobotTypeSupported
} from '$lib/config/model_registry';

export { SUPPORTED_ROBOT_TYPES, type RobotType };

export type RobotModelType = string;

/**
 * Error thrown when attempting to load an unsupported robot type
 */
export class UnsupportedRobotTypeError extends Error {
    constructor(robotType: string) {
        super(`Unsupported robot type: ${robotType}. Supported types: ${SUPPORTED_ROBOT_TYPES.join(', ')}`);
        this.name = 'UnsupportedRobotTypeError';
    }
}

/**
 * Kept for backward compatibility
 */
export class UnsupportedRobotModelError extends Error {
    constructor(modelType: string) {
        super(`Unsupported robot model type: ${modelType}`);
        this.name = 'UnsupportedRobotModelError';
    }
}

/**
 * Input to loadModel: Can be a robot type name ('Delta', 'SerialDH'),
 * a known model name, a complete RobotConfig, or a controller Group.
 */
export type RobotModelInput = RobotType | string | RobotConfig<any> | ConfigGroup;

function isConfigGroup(input: RobotModelInput): input is ConfigGroup {
    return typeof input !== 'string' && 'group_type' in input;
}

function resolveRobotType(input: RobotModelInput): RobotType {
    if (typeof input === 'string') {
        if (isRobotTypeSupported(input)) {
            return input;
        }
        throw new UnsupportedRobotTypeError(
            `Cannot determine robot type for string '${input}'. Supported robot types: ${SUPPORTED_ROBOT_TYPES.join(', ')}`
        );
    }

    if (isConfigGroup(input)) {
        if (input.group_type) {
            if ('Delta' in input.group_type) return 'Delta';
            if ('SerialDH' in input.group_type) return 'SerialDH';
        }
        const groupKeys = input.group_type ? Object.keys(input.group_type).join(', ') : 'none';
        throw new UnsupportedRobotTypeError(
            `Group type '${groupKeys}' has no supported 3D visualization model. Supported types: ${SUPPORTED_ROBOT_TYPES.join(', ')}`
        );
    }

    // It's a RobotConfig
    const modelParams = input.params?.modelParams;
    if (modelParams) {
        if ('baseRadius' in modelParams || 'motorAngles' in modelParams) return 'Delta';
        if (Array.isArray(modelParams.links)) return 'SerialDH';
    }

    throw new UnsupportedRobotTypeError('Cannot determine robot type from configuration parameters');
}

function extractModelName(input: RobotModelInput, robotType: RobotType): string {
    if (typeof input === 'string') {
        if (input === 'Delta') return 'Adeeb-D1000Z';
        if (input === 'SerialDH') return 'KUKA-LBR-iiwa-14-R820';
        return input;
    }

    if (isConfigGroup(input)) {
        return input.model_name || (robotType === 'Delta' ? 'Adeeb-D1000Z' : 'KUKA-LBR-iiwa-14-R820');
    }

    return input.modelId || (robotType === 'Delta' ? 'Adeeb-D1000Z' : 'KUKA-LBR-iiwa-14-R820');
}

export class RobotLoader {
    private static instance: RobotLoader;
    private loadedModels: Map<string, RobotModel>;
    private nextInstanceId = 0;

    private constructor() {
        this.loadedModels = new Map();
    }

    /**
     * Get the singleton instance of the RobotLoader
     */
    public static getInstance(): RobotLoader {
        if (!RobotLoader.instance) {
            RobotLoader.instance = new RobotLoader();
        }
        return RobotLoader.instance;
    }

    /**
     * Load a robot model.
     * The robot type ('Delta' | 'SerialDH') determines the kinematic model.
     * The model_name determines the 3D asset folder (/models/<model_name>/).
     */
    public async loadModel(input: RobotModelInput): Promise<RobotModel> {
        const robotType = resolveRobotType(input);
        const modelName = extractModelName(input, robotType);

        logger.info(`Loading robot model '${modelName}' of type '${robotType}'`);

        // Keep independent instances: multiple configured groups may use the
        // same model asset while requiring separate live poses in the scene.
        const model = await this.createModel(robotType, modelName, input);
        this.loadedModels.set(`${modelName}#${++this.nextInstanceId}`, model);

        return model;
    }

    /** Release one independently loaded model instance. */
    public releaseModel(model: RobotModel): void {
        for (const [key, loaded] of this.loadedModels) {
            if (loaded === model) {
                loaded.dispose();
                this.loadedModels.delete(key);
                return;
            }
        }
        model.dispose();
    }

    /**
     * Create a new unified robot model instance based on robot type
     */
    private async createModel(
        robotType: RobotType,
        modelName: string,
        input: RobotModelInput
    ): Promise<RobotModel> {
        switch (robotType) {
            case 'Delta': {
                if (typeof input === 'string') {
                    return new DeltaRobotModel({ ...DeltaConfig, modelId: modelName });
                }

                if (isConfigGroup(input)) {
                    return new DeltaRobotModel(deltaRobotConfigFromGroup(input));
                }

                const config = input as RobotConfig<DeltaParams>;
                return new DeltaRobotModel({
                    ...config,
                    modelId: config.modelId || modelName
                });
            }

            case 'SerialDH': {
                if (isConfigGroup(input)) {
                    return new SerialDHRobotModel(serialDhRobotConfigFromGroup(input));
                }
                if (typeof input === 'string') {
                    throw new Error(`SerialDH robot model requires a configured controller group`);
                }
                return new SerialDHRobotModel(input as RobotConfig<SerialDHParams>);
            }

            default:
                throw new UnsupportedRobotTypeError(robotType);
        }
    }

    /**
     * Check if a robot kinematic type is supported
     */
    public isTypeSupported(robotType: string): robotType is RobotType {
        return SUPPORTED_ROBOT_TYPES.includes(robotType as RobotType);
    }

    /**
     * Get a list of all supported robot types
     */
    public getSupportedTypes(): RobotType[] {
        return [...SUPPORTED_ROBOT_TYPES];
    }

    /**
     * Reset all loaded models
     */
    public reset(): void {
        this.loadedModels.forEach((model) => {
            model.dispose();
        });
        this.loadedModels.clear();
    }
}

// Export singleton instance
export const robotLoader = RobotLoader.getInstance();
