/**
 * RoboViz Model Store
 * Manages robot model loading and state
 */
import { logger } from '$lib/utils/logger';
import { robotLoader } from '$lib/services/robot_loader';
import type { RobotModel } from '$lib/robo_models/interfaces/robot_model';
import type { RobotModelInput } from '$lib/services/robot_loader';
import { safelyDisposeModel } from './utils.svelte';

/**
 * Create the model store
 */
export function createModelStore() {
  // Private reactive state
  let _currentModel = $state<RobotModel | null>(null);
  let _modelName = $state<string | null>(null);
  let loadGeneration = 0;
  
  /**
   * Load a robot model by id, config, or selected controller group.
   */
  async function loadModel(modelInput: RobotModelInput): Promise<RobotModel> {
    const generation = ++loadGeneration;
    const modelId = typeof modelInput === 'string'
      ? modelInput
      : 'group_type' in modelInput
        ? modelInput.model_name ?? 'unnamed group model'
        : modelInput.modelId;
    logger.info(`Loading robot model: ${modelId}`);
    
    try {
      // Dispose any existing model first without invalidating this request.
      safelyDisposeModel(_currentModel);
      _currentModel = null;
      _modelName = null;
      
      logger.debug(`Creating model instance for: ${modelId}`);
      // Load the new model
      const model = await robotLoader.loadModel(modelInput);
      
      logger.debug(`Model instance created, loading 3D assets for: ${modelId}`);
      // Load 3D assets if needed
      if (typeof model.loadAssets === 'function') {
        await model.loadAssets();
        logger.debug(`3D assets loaded successfully for: ${modelId}`);
      } else {
        logger.warn(`Model ${modelId} does not have loadAssets method`);
      }

      // A config/group change may have started a newer load while the assets
      // were downloading. Never let an older request replace the active model.
      if (generation !== loadGeneration) {
        safelyDisposeModel(model);
        throw new Error('Model load superseded by a newer request');
      }
      
      // Update the state with the new model
      _currentModel = model;
      _modelName = modelId;
      
      logger.info(`Model loaded successfully: ${modelId}`);
      return model;
    } catch (error) {
      if (generation !== loadGeneration) {
        throw error;
      }

      const errorMsg = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to load model ${modelId}: ${errorMsg}`);
      logger.error('Full error details:', error);
      
      // Reset state on failure
      _currentModel = null;
      _modelName = null;
      
      // Re-throw with more context
      throw new Error(`Model loading failed for ${modelId}: ${errorMsg}`);
    }
  }
  
  /**
   * Dispose the current model and clean up resources
   */
  function disposeModel(): void {
    // Invalidate any in-flight asset load before clearing the current model.
    loadGeneration += 1;
    safelyDisposeModel(_currentModel);
    
    // Reset state
    _currentModel = null;
    _modelName = null;
  }
  
  /**
   * Reset the store to its initial state
   */
  function reset(): void {
    disposeModel();
    logger.info('Robot model store reset');
  }
  
  // Return the public API
  return {
    // Readonly state exports
    currentModel: () => _currentModel,
    modelName: () => _modelName,
    
    // Methods
    loadModel,
    disposeModel,
    reset
  };
}

// Create and export the model store instance
export const model = createModelStore();
