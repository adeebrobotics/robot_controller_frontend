/**
 * RoboViz Model Store
 * Manages robot model loading and state
 */
import { logger } from '$lib/utils/logger';
import { robotLoader } from '$lib/services/robot_loader';
import type { RobotModel } from '$lib/robo_models/interfaces/robot_model';
import type { RobotModelType } from '$lib/services/robot_loader';
import { safelyDisposeModel } from './utils.svelte';

/**
 * Create the model store
 */
export function createModelStore() {
  // Private reactive state
  let _currentModel = $state<RobotModel | null>(null);
  let _modelName = $state<string | null>(null);
  
  /**
   * Load a robot model by name
   */
  async function loadModel(modelNameValue: string): Promise<RobotModel> {
    logger.info(`Loading robot model: ${modelNameValue}`);
    
    try {
      // Dispose any existing model first
      disposeModel();
      
      // Load the new model
      const model = await robotLoader.loadModel(modelNameValue as RobotModelType);
      
      // Load 3D assets if needed
      if (typeof model.loadAssets === 'function') {
        await model.loadAssets();
      }
      
      // Update the state with the new model
      _currentModel = model;
      _modelName = modelNameValue;
      
      logger.info(`Model loaded successfully: ${modelNameValue}`);
      return model;
    } catch (error) {
      logger.error(`Failed to load model ${modelNameValue}:`, error);
      throw error;
    }
  }
  
  /**
   * Dispose the current model and clean up resources
   */
  function disposeModel(): void {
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

logger.debug('RoboViz model store created');
