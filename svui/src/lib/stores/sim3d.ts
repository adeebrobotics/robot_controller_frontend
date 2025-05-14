import { writable, derived, get } from 'svelte/store';
import { Vector3 } from 'three';
import type { RobotModel } from '$lib/robo_models/interfaces/robot_model';
import { robotLoader } from '$lib/services/robot_loader';
import type { RobotModelType } from '$lib/services/robot_loader';
import { isSimulationModeActive, isConnected } from './server';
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
  modelType: RobotModelType | null;
  modelParams: Record<string, any>;
  isKinematicAutoUpdateActive: boolean;
  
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
  modelType: null,
  modelParams: {},
  isKinematicAutoUpdateActive: true,
  
  // Default UI settings
  showGrid: true,
  showAxes: true,
  showTrails: false,
  cameraPosition: { x: 500, y: 500, z: 500 },
  cameraTarget: { x: 0, y: 0, z: 0 }
};

// This block is removed as we'll now get defaults from the model instances

/**
 * Create the 3D simulation store
 * Focused on UI-specific state for the 3D panel, model selection, and local update control
 */
function createSim3DStore() {
  const { subscribe, set, update } = writable<Sim3DState>(initialState);
  
  // Reference to the robot model
  let robotModel: RobotModel | null = null;
  
  // Helper function to update robot model positions based on robotState
  const updateRobotModelPositions = () => {
    if (robotModel) {
      const currentRobotState = get(robotState);
      if (currentRobotState) {
        // Create a RobotState object from the TCP data
        const robotModelState = {
          modelParams: {
            // Store the TCP position in a format the model can use
            endEffectorPosition: currentRobotState.tcp.position,
            // Include orientation if needed by the model
            endEffectorOrientation: currentRobotState.tcp.orientation
          },
          modelType: get(sim3dStore).modelType || undefined
        };
        
        // Update the robot model with the current state
        robotModel.updateKinematics(robotModelState);
      }
    }
  };

  // We need to initialize the values 
  
  /**
   * Initialize the model with the specified type and optional initial parameters
   * This function sets up the store with the appropriate parameters for the model type
   */
  const initializeModel = async (modelType: RobotModelType, initialParams?: Record<string, any>) => {
    try {
      // Get an instance of the robot model
      const model = await robotLoader.loadModel(modelType);
      
      // Get default parameters from the model instance
      const defaults = model.getDefaultParams();
      
      // Merge defaults with any provided initial parameters
      const mergedParams = { ...defaults, ...(initialParams || {}) };
      
      // Update the store
      update(state => ({
        ...state,
        modelType,
        modelParams: mergedParams
      }));
      
    } catch (error) {
      console.error(`Failed to initialize model ${modelType}:`, error);
    }
  };
  
  /**
   * Update model parameters
   * This function allows updating any subset of the model parameters
   */
  const updateParams = (newParams: Record<string, any>) => {
    update(state => ({
      ...state,
      modelParams: {
        ...state.modelParams,
        ...newParams
      }
    }));
    
    // Removed redundant call to updateRobotModelPositions()
    // The $effect in sim3d.svelte handles this reactively.
  };

  /**
   * Start automatic updates of model parameters
   *
   * Note: This function and the associated fetchLatestRobotParams function were removed
   * as they were identified as unused in the code analysis review.
   * The function generated random data and was not used by any components.
   */
  /**
   * Toggle kinematic auto-update for the 3D panel
   * This controls whether the 3D view automatically updates with new position data
   */
  const toggleKinematicAutoUpdate = () => {
    update(state => ({
      ...state,
      isKinematicAutoUpdateActive: !state.isKinematicAutoUpdateActive
    }));
    
    logger.info(`Kinematic auto-update ${get(sim3dStore).isKinematicAutoUpdateActive ? 'enabled' : 'disabled'}`);
  };

  return {
    subscribe,
    
    /**
     * Initialize a model with the specified type and optional initial parameters
     * This function sets up the store with the appropriate parameters for the model type
     */
    initializeModel: async (modelType: RobotModelType, initialParams?: Record<string, any>) => {
      try {
        // Get an instance of the robot model
        const model = await robotLoader.loadModel(modelType);
        
        // Get default parameters from the model instance
        const defaults = model.getDefaultParams();
        
        // Merge defaults with any provided initial parameters
        const mergedParams = { ...defaults, ...(initialParams || {}) };
        
        // Update the store
        update(state => ({
          ...state,
          modelType,
          modelParams: mergedParams
        }));
        
        logger.info(`Model initialized: ${modelType}`);
      } catch (error) {
        logger.error(`Failed to initialize model ${modelType}:`, error);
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
     * Set the robot model instance
     */
    setRobotModel: (model: RobotModel) => {
      robotModel = model;
      // Also update the store state so the model is accessible via the store
      update(state => ({
        ...state,
        robotModel: model
      }));
      logger.debug('Robot model set in sim3d store');
    },
    
    /**
     * Connect to the robot controller
     * In the new architecture, this delegates to serverStore for actual connection
     * but enables kinematic auto-update for the 3D panel
     */
    connect: async () => {
      logger.info('Sim3D Store: connect called - delegating to serverStore');
      
      // Enable kinematic auto-update
      update(state => ({
        ...state,
        isKinematicAutoUpdateActive: true
      }));
      
      // Return true to maintain API compatibility
      return true;
    },
    
    /**
     * Disconnect from the robot controller
     * In the new architecture, this disables kinematic auto-update for the 3D panel
     */
    disconnect: () => {
      logger.info('Sim3D Store: disconnect called');
      
      // Disable kinematic auto-update
      update(state => ({
        ...state,
        isKinematicAutoUpdateActive: false
      }));
    },
    
    /**
     * Start automatic updates of model parameters
     * In the new architecture, this enables kinematic auto-update
     */
    startAutoUpdates: () => {
      logger.info('Sim3D Store: startAutoUpdates called');
      
      // Enable kinematic auto-update
      update(state => ({
        ...state,
        isKinematicAutoUpdateActive: true
      }));
      
      // Actually start the position updater
      startPositionUpdater();
    },
    
    /**
     * Stop automatic updates of model parameters
     * In the new architecture, this disables kinematic auto-update
     */
    stopAutoUpdates: () => {
      logger.info('Sim3D Store: stopAutoUpdates called');
      
      // Disable kinematic auto-update
      update(state => ({
        ...state,
        isKinematicAutoUpdateActive: false
      }));
      
      // Stop the position updater
      stopPositionUpdater();
    },
    
    /**
     * Toggle simulation mode
     * In the new architecture, this delegates to serverStore
     */
    toggleSimulationMode: () => {
      logger.info('Sim3D Store: toggleSimulationMode called - delegating to serverStore');
      import('./server').then(({ serverStore }) => {
        serverStore.toggleSimulationMode();
      });
    },
    
    /**
     * Toggle kinematic auto-update for the 3D panel
     */
    toggleKinematicAutoUpdate,
    
    /**
     * Set kinematic auto-update state
     */
    setKinematicAutoUpdate: (active: boolean) => {
      update(state => ({
        ...state,
        isKinematicAutoUpdateActive: active
      }));
      logger.info(`Kinematic auto-update set to ${active ? 'enabled' : 'disabled'}`);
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
      if (!state.modelType) return;
      
      try {
        // Get an instance of the robot model
        const model = await robotLoader.loadModel(state.modelType);
        
        // Get default parameters from the model instance
        const defaults = model.getDefaultParams();
        
        // Update with default parameters
        update(state => ({
          ...state,
          modelParams: defaults
        }));
        
        logger.info('Reset to default position');
      } catch (error) {
        logger.error(`Failed to reset model ${state.modelType} to defaults:`, error);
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
export const modelType = derived(sim3dStore, $store => $store.modelType);
export const isKinematicAutoUpdateActive = derived(sim3dStore, $store => $store.isKinematicAutoUpdateActive);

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
  
  // Otherwise, load the model based on the model type
  if (!state.modelType) return null;
  
  try {
    return await robotLoader.loadModel(state.modelType);
  } catch (error) {
    logger.error('Failed to get robot model:', error);
    return null;
  }
};
