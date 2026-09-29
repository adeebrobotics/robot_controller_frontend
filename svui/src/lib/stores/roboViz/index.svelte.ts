/**
 * RoboViz Store
 * Main export file for the robot visualization store
 * Combines model and position functionality into a unified API
 */
import { logger } from '$lib/utils/logger';
import type { RobotModel, RobotPartOrientations } from '$lib/robo_models/interfaces/robot_model';
import type { RobotModelInput } from '$lib/services/robot_loader';
import type { RoboVizStore } from './types';
import { model } from './model.svelte';
import { controllerStatus, onPositionChange } from '../controller/runtime/status.svelte';
import { startPositionTracking, stopPositionTracking } from '../system/runtime.svelte';

/**
 * Non-reactive snapshot of the latest part orientations.
 *
 * Kinematics runs here, imperatively, in response to position-service updates.
 * The 3D renderer's animation loop reads from this holder via getLatestOrientations().
 * No $derived / $effect is involved in the per-tick path.
 */
let latestOrientations: RobotPartOrientations | null = null;

/**
 * Single source of truth for "what is the current renderable snapshot?".
 *
 * Reads the live state from both stores and falls back to the model's
 * default pose when no live position has arrived yet. Idempotent: any
 * caller (status-listener, model-load callback, reset) can invoke it and
 * the result is always a single snapshot assigned to `latestOrientations`.
 */
function refreshLatestOrientations(): void {
  const m = model.currentModel();
  if (!m) {
    latestOrientations = null;
    return;
  }
  // Prefer the live position when one is available; fall back to the model's
  // default pose so the renderer has something to draw before the first
  // status update lands, and so model-load triggers the same path as the
  // status listener without a separate seed helper.
  const pos = controllerStatus.currentPosition() ?? m.getDefaultPosition();
  try {
    latestOrientations = m.getPartOrientations(pos);
  } catch (error) {
    logger.error('Failed to compute part orientations:', error);
    latestOrientations = null;
  }
}

/**
 * The viz3d function subscribed to position changes. Driven by
 * controllerStatus.updateStatus(), which fires the listener once per
 * status flip. Delegates to the shared refresh function so the snapshot
 * is computed through the same code path used at model-load time.
 */
onPositionChange(() => {
  refreshLatestOrientations();
});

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
    latestOrientations = null;
    controllerStatus.setSelectedGroupIndex(0);
    refreshLatestOrientations();
    logger.info('RoboViz store reset');
  }

  // Return the combined public API
  return {
    // Model store exports
    currentModel: model.currentModel,
    modelName: model.modelName,
    loadModel: async (modelInput: RobotModelInput): Promise<RobotModel> => {
      const loadedModel = await model.loadModel(modelInput);
      // Same recomputation path as the status listener.
      refreshLatestOrientations();
      return loadedModel;
    },
    disposeModel: model.disposeModel,

    // Position store exports (now from controller status store)
    currentPosition: controllerStatus.currentPosition,
    getLatestOrientations: () => latestOrientations,
    selectedGroupIndex: controllerStatus.selectedGroupIndex,
    setSelectedGroupIndex: controllerStatus.setSelectedGroupIndex,
    startPositionTracking,
    stopPositionTracking,

    // Combined methods
    reset
  };
}

// Create and export the store instance
export const roboVizStore = createRoboVizStore();

// Re-export types for convenience
export * from './types';
