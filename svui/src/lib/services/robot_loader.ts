import type { RobotModel } from '../robo_models/interfaces/robot_model';
import { ARC1000Model } from '../robo_models/ARC1000/ARC1000_model';

/**
 * Available robot model types that can be loaded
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
     * @param modelType The type of robot model to load
     * @returns Promise resolving to the loaded robot model
     * @throws UnsupportedRobotModelError if the model type is not supported
     */
    public async loadModel(modelType: RobotModelType): Promise<RobotModel> {
        // Check if model is already loaded
        const existingModel = this.loadedModels.get(modelType);
        if (existingModel) {
            return existingModel;
        }

        // Create and initialize new model
        const model = await this.createModel(modelType);
        await model.loadAssets();
        
        // Cache the loaded model
        this.loadedModels.set(modelType, model);
        
        return model;
    }

    /**
     * Create a new instance of the specified robot model type
     */
    private async createModel(modelType: RobotModelType): Promise<RobotModel> {
        switch (modelType) {
            case 'ARC1000':
                return new ARC1000Model();
            default:
                throw new UnsupportedRobotModelError(modelType);
        }
    }

    /**
     * Dispose of a loaded robot model
     */
    public disposeModel(modelType: RobotModelType): void {
        const model = this.loadedModels.get(modelType);
        if (model) {
            model.dispose();
            this.loadedModels.delete(modelType);
        }
    }

    /**
     * Dispose of all loaded robot models
     */
    public disposeAll(): void {
        this.loadedModels.forEach(model => model.dispose());
        this.loadedModels.clear();
    }

    /**
     * Check if a model type is supported
     */
    public isModelSupported(modelType: string): modelType is RobotModelType {
        return modelType === 'ARC1000';
    }

    /**
     * Get a list of all supported robot model types
     */
    public getSupportedModels(): RobotModelType[] {
        return ['ARC1000'];
    }
}

// Export singleton instance
export const robotLoader = RobotLoader.getInstance();