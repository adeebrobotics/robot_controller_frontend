/**
 * RoboViz Types
 * Type definitions for the robot visualization store
 */
import type { RobotModel, RobotPartOrientations } from '$lib/robo_models/interfaces/robot_model';
import type { RobotModelInput } from '$lib/services/robot_loader';

/**
 * Position data type
 * This is intentionally kept as 'any' to match the original implementation
 * but could be refined in the future
 */
export type PositionData = any;

/**
 * Model store interface
 */
export interface ModelStore {
  // State getters
  currentModel: () => RobotModel | null;
  modelName: () => string | null;
  
  // Methods
  loadModel: (modelInput: RobotModelInput) => Promise<RobotModel>;
  disposeModel: () => void;
  reset: () => void;
}

/**
 * Position store interface
 */
export interface PositionStore {
  // State getters
  currentPosition: () => PositionData | null;
  partOrientations: () => RobotPartOrientations | null;
  selectedGroupIndex: () => number;
  
  // Methods
  updatePosition: (position: PositionData) => void;
  startPositionTracking: () => void;
  stopPositionTracking: () => void;
  setSelectedGroupIndex: (index: number) => void;
}

/**
 * Combined RoboViz store interface
 */
export interface RoboVizStore extends ModelStore, PositionStore {
  // Additional combined methods can be added here
}
