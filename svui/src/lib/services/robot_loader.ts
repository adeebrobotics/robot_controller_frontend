import type { RobotModel } from '../robo_models/interfaces/robot_model';
import type { RobotConfig } from '../robo_models/interfaces/robot_config';
import type { Group as ControllerGroup } from '$lib/types/controller.types';
import { DeltaRobotModel } from '../robo_models/delta/delta_model';
import { DeltaConfig, deltaRobotConfigFromGroup, type DeltaParams } from '../robo_models/delta/delta_config';
import { SerialDHRobotModel } from '../robo_models/serial_dh/serial_dh_model';
import { serialDhRobotConfigFromGroup, type SerialDHParams } from '../robo_models/serial_dh/serial_dh_config';
import { logger } from '$lib/utils/logger';

/**
 * Supported robot model types - single source of truth
 */
export const SUPPORTED_ROBOT_MODELS = ['Adeeb-D1000Z', 'KUKA-LBR-iiwa-14-R820'] as const;

/**
 * Available robot model types for position tracking
 */
export type RobotModelType = typeof SUPPORTED_ROBOT_MODELS[number];

/**
 * Error thrown when attempting to load an unsupported robot model
 */
export class UnsupportedRobotModelError extends Error {
    constructor(modelType: string) {
        super(`Unsupported robot model type: ${modelType}`);
        this.name = 'UnsupportedRobotModelError';
    }
}

/**
 * Service for managing robot models using the unified RobotModel interface.
 * This service creates and manages robot model instances that handle both
 * 3D visualization and position tracking.
 */

// TODO: We might note need this split, If we only have the model type, we can
// probably generate the default config and pass it here.
export type RobotModelInput = RobotModelType | RobotConfig<any> | ControllerGroup;

function isControllerGroup(input: RobotModelInput): input is ControllerGroup {
    return typeof input !== 'string' && 'group_type' in input;
}

export class RobotLoader {
    private static instance: RobotLoader;
    private loadedModels: Map<string, RobotModel>;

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
     * Load a robot model of the specified type.
     * If the model has already been loaded, returns the existing instance.
     *
     * @param modelName The name/type of robot model to load
     * @returns The loaded robot model (handles both position tracking and 3D visualization)
     * @throws UnsupportedRobotModelError if the model type is not supported
     */
    public async loadModel(input: RobotModelInput): Promise<RobotModel> {
        const modelName = this.getModelName(input);

        // Always recreate to ensure latest runtime config is applied
        const existingModel = this.loadedModels.get(modelName);
        if (existingModel) {
            existingModel.dispose();
            this.loadedModels.delete(modelName);
        }

        const model = await this.createModel(modelName, input);
        this.loadedModels.set(modelName, model);

        return model;
    }

    /**
     * Create a new unified robot model instance
     */
    private async createModel(modelName: RobotModelType, input: RobotModelInput): Promise<RobotModel> {
        switch (modelName) {
            case 'Adeeb-D1000Z': {
                if (typeof input === 'string') {
                    return new DeltaRobotModel(DeltaConfig);
                }

                if (isControllerGroup(input)) {
                    if (!('Delta' in input.group_type)) {
                        throw new Error(`Group type does not match configured model '${modelName}'`);
                    }
                    return new DeltaRobotModel(deltaRobotConfigFromGroup(input));
                }

                const config = input as RobotConfig<DeltaParams>;
                return new DeltaRobotModel(config);
            }

            case 'KUKA-LBR-iiwa-14-R820': {
                if (isControllerGroup(input)) {
                    return new SerialDHRobotModel(serialDhRobotConfigFromGroup(input));
                }
                if (typeof input === 'string') {
                    throw new Error(`Model '${modelName}' requires a configured group`);
                }
                return new SerialDHRobotModel(input as RobotConfig<SerialDHParams>);
            }
            default:
                throw new UnsupportedRobotModelError(modelName);
        }
    }

    private getModelName(input: RobotModelInput): RobotModelType {
        if (typeof input === 'string') {
            if (!this.isModelSupported(input)) {
                throw new UnsupportedRobotModelError(input);
            }
            return input;
        }

        const modelName = isControllerGroup(input) ? input.model_name : input.modelId;
        if (!modelName) {
            throw new UnsupportedRobotModelError('missing group model_name');
        }
        if (!this.isModelSupported(modelName)) {
            throw new UnsupportedRobotModelError(modelName);
        }

        return modelName;
    }

    /**
     * Check if a model type is supported
     */
    public isModelSupported(modelName: string): modelName is RobotModelType {
        return SUPPORTED_ROBOT_MODELS.includes(modelName as RobotModelType);
    }

    /**
     * Get a list of all supported robot model types
     */
    public getSupportedModels(): RobotModelType[] {
        return [...SUPPORTED_ROBOT_MODELS];
    }

    /**
     * Reset all loaded models
     *
     * TODO: DEBUG: there seem to be something wrong with this. Check later.
     */
    public reset(): void {
        this.loadedModels.forEach((model) => {
            model.dispose();
            // model.reset(); // TODO: do we need?
        });
        this.loadedModels.clear();
    }
}

// Export singleton instance
export const robotLoader = RobotLoader.getInstance();
