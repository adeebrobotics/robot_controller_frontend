import type { RobotModel } from '../robo_models/interfaces/robot_model';
import { ARC1000RobotModel } from '../robo_models/ARC1000/ARC1000_model';
import { kuka7AxisModel } from '../robo_models/kuka_7_axis/kuka_7_axis_model';
import { logger } from '$lib/utils/logger';

/**
 * Available robot model types for position tracking
 */
export type RobotModelType = 'ARC1000' | 'kuka_7_axis';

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
            case 'ARC1000':
                // Use the simplified ARC1000RobotModel that implements the unified interface
                return kuka7AxisModel;

            case 'kuka_7_axis':
                return kuka7AxisModel;
            default:
                throw new UnsupportedRobotModelError(modelName);
        }
    }

    /**
     * Dispose of a loaded model
     */
    public disposeModel(modelName: RobotModelType): void {
        const model = this.loadedModels.get(modelName);
        if (model) {
            model.dispose();
            model.reset();
            this.loadedModels.delete(modelName);
        }
    }

    /**
     * Check if a model type is supported
     */
    public isModelSupported(modelName: string): modelName is RobotModelType {
        return modelName === 'ARC1000' || modelName === 'kuka_7_axis';
    }

    /**
     * Get a list of all supported robot model types
     */
    public getSupportedModels(): RobotModelType[] {
        return ['kuka_7_axis', 'ARC1000'];
    }

    /**
     * Reset all loaded models
     */
    public reset(): void {
        this.loadedModels.forEach((model, modelName) => {
            model.dispose();
            model.reset();
        });
        this.loadedModels.clear();
    }
}

// Export singleton instance
export const robotLoader = RobotLoader.getInstance();