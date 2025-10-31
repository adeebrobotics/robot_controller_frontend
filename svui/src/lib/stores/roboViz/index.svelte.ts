/**
 * RoboViz Store
 * Main export file for the robot visualization store
 * Combines model and position functionality into a unified API
 */
console.log("position module loaded:", position);
import { logger } from '$lib/utils/logger';
import type { RobotModel } from '$lib/robo_models/interfaces/robot_model';
import type { RoboVizStore } from './types';
import { model } from './model.svelte';
import { position } from './position.svelte';

/**
 * Create and export the combined roboViz store
 * This provides a unified API that matches the original RobotModelStore interface
 */
function createRoboVizStore(): RoboVizStore {
  /**
   * Reset the entire store
   */
  function reset(): void {
    position.stopPositionTracking();
    model.reset();
    position.setSelectedGroupIndex(0);
    logger.info('RoboViz store reset');
  }
  
  // Return the combined public API
  return {
    // Model store exports
    currentModel: model.currentModel,
    modelName: model.modelName,
    loadModel: async (modelName: string): Promise<RobotModel> => {
      const loadedModel = await model.loadModel(modelName);
      position.applyDefaultPosition();
      return loadedModel;
    },
    disposeModel: model.disposeModel,
    
    // Position store exports
    currentPosition: position.currentPosition,
    partOrientations: position.partOrientations,
    selectedGroupIndex: position.selectedGroupIndex,
    updatePosition: position.updatePosition,
    setSelectedGroupIndex: position.setSelectedGroupIndex,
    startPositionTracking: position.startPositionTracking,
    stopPositionTracking: position.stopPositionTracking,
    
    // Combined methods
    reset
  };
}

// Create and export the store instance
export const roboVizStore = createRoboVizStore();

// Re-export types for convenience
export * from './types';

logger.debug('RoboViz store created and exported');