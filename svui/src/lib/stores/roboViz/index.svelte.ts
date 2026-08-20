/**
 * RoboViz Store
 * Main export file for the robot visualization store
 * Combines model and position functionality into a unified API
 */
import { logger } from '$lib/utils/logger';
import type { RobotModel } from '$lib/robo_models/interfaces/robot_model';
import type { RobotModelInput } from '$lib/services/robot_loader';
import type { RoboVizStore } from './types';
import { model } from './model.svelte';
import { controllerStatus } from '../controller/status.svelte';
import { startTracking, stopTracking } from '../system/runtime.svelte';
import { calculatePartOrientations } from './utils.svelte';

/**
 * Create and export the combined roboViz store
 * This provides a unified API that matches the original RobotModelStore interface
 */
function createRoboVizStore(): RoboVizStore {
  /**
   * Reset the entire store
   */
  function reset(): void {
    // Tracking state lives in the system/runtime store and is not owned
    // by roboViz; resetting the viz store does not stop the polling loop.
    model.reset();
    controllerStatus.setSelectedGroupIndex(0);
    logger.info('RoboViz store reset');
  }
  
  // Computed part orientations from model and position
  const _partOrientations = $derived.by(() => {
    const currentModel = model.currentModel();
    const currentPosition = controllerStatus.currentPosition();
    return calculatePartOrientations(currentModel, currentPosition);
  });
  
  // Return the combined public API
  return {
    // Model store exports
    currentModel: model.currentModel,
    modelName: model.modelName,
    loadModel: async (modelInput: RobotModelInput): Promise<RobotModel> => {
      const loadedModel = await model.loadModel(modelInput);
      // Note: Default position handling moved to controller status store
      return loadedModel;
    },
    disposeModel: model.disposeModel,
    
    // Position store exports (now from controller status store)
    currentPosition: controllerStatus.currentPosition,
    partOrientations: () => _partOrientations,
    selectedGroupIndex: controllerStatus.selectedGroupIndex,
    updatePosition: (position: any) => {
      // Position updates now handled automatically by status store
      logger.debug('Position update delegated to controller status store');
    },
    setSelectedGroupIndex: controllerStatus.setSelectedGroupIndex,
    startPositionTracking: startTracking,
    stopPositionTracking: stopTracking,
    
    // Combined methods
    reset
  };
}

// Create and export the store instance
export const roboVizStore = createRoboVizStore();

// Re-export types for convenience
export * from './types';