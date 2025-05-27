import { writable, derived, get } from 'svelte/store';
import { Vector3 } from 'three';
import type { RobotModel } from '$lib/robo_models/interfaces/robot_model';
import { robotLoader } from '$lib/services/robot_loader';
import type { RobotModelType } from '$lib/services/robot_loader';
import { isSimulation, isConnected, serverStore } from './server';
import { robotState, type IRobotPos } from './robotState';
import { logger } from '$lib/logger';
import { startPositionUpdater, stopPositionUpdater } from '$lib/services/position-updater';

const UPDATE_INTERVAL = 1000; // Update interval in milliseconds

/**
 * Interface for the 3D simulation store state
 * Focused on UI-specific state for the 3D panel and model selection
 */
interface Sim3DState {
  selectedGroupIndex: number;
  modelName: string | null;
  modelParams: Record<string, any>;
  
  // UI-specific display settings
  showGrid: boolean;
  showAxes: boolean;
  showTrails: boolean;
  cameraPosition: { x: number; y: number; z: number };
  cameraTarget: { x: number; y: number; z: number };
  
  // Reference to the active robot model instance
  robotModel?: RobotModel | null;
}

// Default initial values for the 3D panel
const initialState: Sim3DState = {
  selectedGroupIndex: 0,
  modelName: null,
  modelParams: {},
  robotModel: null,
  
  // Default UI settings
  showGrid: true,
  showAxes: true,
  showTrails: false,
  cameraPosition: { x: 500, y: 500, z: 500 },
  cameraTarget: { x: 0, y: 0, z: 0 }
};

/**
 * Create the 3D simulation store
 * Focused on UI-specific state for the 3D panel, model selection, and local update control
 */
function createSim3DStore() {
  const { subscribe, set, update } = writable<Sim3DState>(initialState);
  
  return {
    subscribe,
    
    /**
     * Initialize a model with the specified name and optional initial parameters
     * This function:
     * - Loads the robot model of the given name
     * - Sets up the store with the appropriate parameters for the model
     * - Returns the loaded model for use in the renderer
     */
    initializeModel: async (modelName: string, initialParams?: Record<string, any>): Promise<RobotModel | null> => {
      try {
        // Get an instance of the robot model
        const model = await robotLoader.loadModel(modelName);
        
        // Get default parameters from the model instance
        const defaults = model.getDefaultParams();
        
        // Merge defaults with any provided initial parameters
        const mergedParams = { ...defaults, ...(initialParams || {}) };
        
        // Update the store with both model name, parameters and the model instance
        update(state => ({
          ...state,
          modelName,
          modelParams: mergedParams,
          robotModel: model
        }));
        
        // Also inform the server store about the model name
        serverStore.setRobotModel(modelName);
        
        logger.info(`Model initialized: ${modelName}`);
        return model;
      } catch (error) {
        logger.error(`Failed to initialize model ${modelName}:`, error);
        return null;
      }
    },
    
    /**
     * Update model parameters
     * This function allows updating any subset of the model parameters
     */
    updateParams: (newParams: Record<string, any>) => {
      update(state => ({
        ...state,
        modelParams: {
          ...state.modelParams,
          ...newParams
        }
      }));
    },
    
    /**
     * Set selected group index
     */
    setSelectedGroupIndex: (index: number) => {
      update(state => ({
        ...state,
        selectedGroupIndex: index
      }));
    },
    
    /**
     * Reset to default position for the current model
     */
    resetToDefault: async () => {
      const state = get(sim3dStore);
      if (!state.modelName) return;
      
      try {
        // Get default parameters from the model instance if we have one
        const defaults = state.robotModel ? 
          state.robotModel.getDefaultParams() : 
          (await robotLoader.loadModel(state.modelName)).getDefaultParams();
        
        // Update with default parameters
        update(state => ({
          ...state,
          modelParams: defaults
        }));
        
        logger.info('Reset to default position');
      } catch (error) {
        logger.error(`Failed to reset model ${state.modelName} to defaults:`, error);
      }
    },
    
    /**
     * Update UI display settings
     */
    updateDisplaySettings: (settings: Partial<{
      showGrid: boolean;
      showAxes: boolean;
      showTrails: boolean;
      cameraPosition: { x: number; y: number; z: number };
      cameraTarget: { x: number; y: number; z: number };
    }>) => {
      update(state => ({
        ...state,
        ...settings
      }));
    }
  };
}

// Create and export the store instance
export const sim3dStore = createSim3DStore();

// Derived stores for common properties
export const modelName = derived(sim3dStore, $store => $store.modelName);

// Derived stores for UI display settings
export const showGrid = derived(sim3dStore, $store => $store.showGrid);
export const showAxes = derived(sim3dStore, $store => $store.showAxes);
export const showTrails = derived(sim3dStore, $store => $store.showTrails);

// Helper function to get model parameters with type safety
export const getModelParam = <T>(paramName: string, defaultValue: T): T => {
  const state = get(sim3dStore);
  return state.modelParams[paramName] ?? defaultValue;
};

// Helper function to get the current robot model (async)
export const getRobotModel = async (): Promise<RobotModel | null> => {
  const state = get(sim3dStore);
  
  // If we have a model instance in the store, use it
  if (state.robotModel) {
    return state.robotModel;
  }
  
  // Otherwise, load the model based on the model name
  if (!state.modelName) return null;
  
  try {
    return await robotLoader.loadModel(state.modelName);
  } catch (error) {
    logger.error('Failed to get robot model:', error);
    return null;
  }
};
