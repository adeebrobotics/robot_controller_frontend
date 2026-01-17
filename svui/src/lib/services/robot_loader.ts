import type { RobotModel } from '$lib/robo_models/interfaces/robot_model';
import { DeltaRobotModel } from '$lib/robo_models/delta/delta_model';
import { kuka7AxisModel } from '$lib/robo_models/kuka_7_axis/kuka_7_axis_model';
import { logger } from '$lib/utils/logger';

/**
 * Supported robot model types - single source of truth
 */
export const SUPPORTED_ROBOT_MODELS = ['D1000Z', 'kuka_7_axis'] as const;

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
    public async loadModel(modelName: RobotModelType): Promise<RobotModel> {
        // Check if model is already loaded
        const existingModel = this.loadedModels.get(modelName);
        if (existingModel) {
            return existingModel;
        }

        // Create new unified model
        const model = await this.createModel(modelName);

        // Cache the loaded model
        this.loadedModels.set(modelName, model);

        return model;
    }

    /**
     * Create a new unified robot model instance
     */
    private async createModel(modelName: RobotModelType): Promise<RobotModel> {
        switch (modelName) {
            case 'D1000Z':
                // Use the simplified DeltaRobotModel that implements the unified interface
                return new DeltaRobotModel();
            case 'kuka_7_axis':
                return kuka7AxisModel;
            default:
                throw new UnsupportedRobotModelError(modelName);
        }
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