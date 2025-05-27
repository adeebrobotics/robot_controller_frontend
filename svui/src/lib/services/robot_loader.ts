import type { RobotModel } from '../robo_models/interfaces/robot_model';
import { ARC1000Model } from '../robo_models/ARC1000/ARC1000_model';
import { logger } from '$lib/logger';

/**
 * Available built-in robot model types
 */
export type RobotModelType = 'ARC1000';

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
 * Service for loading robot models and their assets.
 * This service acts as a factory for creating robot model instances
 * and manages their initialization.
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
     * @returns Promise resolving to the loaded robot model
     * @throws UnsupportedRobotModelError if the model type is not supported
     */
    public async loadModel(modelName: string): Promise<RobotModel> {
        // Check if model is already loaded
        const existingModel = this.loadedModels.get(modelName);
        if (existingModel) {
            return existingModel;
        }

        // Create and initialize new model
        try {
            const model = await this.createModel(modelName);
            await model.loadAssets();
            
            // Cache the loaded model
            this.loadedModels.set(modelName, model);
            
            return model;
        } catch (error) {
            logger.error(`Failed to load model: ${modelName}`, error);
            throw error;
        }
    }

    /**
     * Create a new instance of the specified robot model type
     */
    private async createModel(modelName: string): Promise<RobotModel> {
        // Try to match the model name to our available models
        // For now, we treat all unknown models as ARC1000 for backward compatibility
        switch (modelName) {
            case 'ARC1000':
                return new ARC1000Model();
            default:
                // If not a built-in model, check if it's a valid format for a custom model
                if (modelName && modelName.trim() !== '') {
                    logger.warn(`Unknown model type: ${modelName}, falling back to ARC1000`);
                    return new ARC1000Model();
                }
                throw new UnsupportedRobotModelError(modelName);
        }
    }

    /**
     * Dispose of a loaded robot model
     */
    public disposeModel(modelName: string): void {
        const model = this.loadedModels.get(modelName);
        if (model) {
            model.dispose();
            this.loadedModels.delete(modelName);
        }
    }

    /**
     * Check if a model type is supported
     */
    public isModelSupported(modelName: string): boolean {
        // For now, any non-empty string is considered "supported" since we'll default to ARC1000
        return modelName === 'ARC1000' || (!!modelName && modelName.trim() !== '');
    }

    /**
     * Get a list of all supported built-in robot model types
     */
    public getSupportedModels(): RobotModelType[] {
        return ['ARC1000'];
    }
}

// Export singleton instance
export const robotLoader = RobotLoader.getInstance();