import { writable, derived, get } from 'svelte/store';
import { Vector3 } from 'three';
import type { RobotModel, RobotState } from '$lib/robo_models/interfaces/robot_model';
import { networkService } from '$lib/services/network.service';
import { motionService } from '$lib/services/motion.service';
import { robotLoader } from '$lib/services/robot_loader';
import type { RobotModelType } from '$lib/services/robot_loader';
import type { ARC1000State } from '$lib/robo_models/ARC1000/ARC1000_types';

const UPDATE_INTERVAL = 1000; // Update every 100ms

/**
 * Interface for the 3D simulation store state
 * Uses a generic modelParams structure to support different robot models
 */
interface Sim3DState {
  isConnected: boolean;
  isSimulationMode: boolean;
  isAnimating: boolean;
  selectedGroupIndex: number;
  modelType: RobotModelType | null;
  modelParams: Record<string, any>;
  isAutoUpdating: boolean;
}

// Default initial values for the simulation
const initialState: Sim3DState = {
  isConnected: false,
  isSimulationMode: true,
  isAnimating: false,
  selectedGroupIndex: 0,
  modelType: null,
  modelParams: {},
  isAutoUpdating: false
};

// This block is removed as we'll now get defaults from the model instances

function createSim3DStore() {
  const { subscribe, set, update } = writable<Sim3DState>(initialState);
  
  // Reference to the robot model
  let robotModel: RobotModel | null = null;
  let updateIntervalId: number | null = null;
  let autoUpdateIntervalId: number | null = null;
  
  /**
   * Placeholder function to fetch latest robot parameters from an API
   * In a real implementation, this would make an actual API call
   * @param modelType The type of robot model
   * @returns Promise with mock data simulating an API response
   */
  // Removed fetchLatestRobotParams function as it was unused and generated random data
  // This was identified as redundant in the code analysis review
  
  // Helper function to update robot model positions
  const updateRobotModelPositions = () => {
    if (robotModel) {
      const state = get(sim3dStore);
      
      // Create a RobotState object from the current modelParams
      const robotState: RobotState = {
        // Include the full modelParams object for model-agnostic access
        modelParams: state.modelParams,
        modelType: state.modelType || undefined
      };
      
      // Update the robot model with the current state
      robotModel.updateKinematics(robotState);
    }
  };

  // Helper function to fetch and update position data
  const fetchPositionData = async () => {
    console.log('Sim3D Store: fetchPositionData called');
    if (!robotModel) return;
    
    try {
      console.log('Sim3D Store: fetchPositionData - before get(sim3dStore)');
      const state = get(sim3dStore);
      
      if (state.isSimulationMode) {
        // Simulation mode - use the robot model's getNextSamplePosition method
        console.log('Sim3D Store: Getting next sample position for simulation mode');
        const samplePos = robotModel.getNextSamplePosition();
        if (samplePos) {
          console.log('Sim3D Store: Generated sample position:', JSON.stringify(samplePos));
          // Extract parameters in a model-agnostic way
          const params: Record<string, any> = {};
          
          // Handle joint angles with various possible property names
          if (samplePos.jpAngles) params.jointAngles = samplePos.jpAngles;
          else if (samplePos.jointAngles) params.jointAngles = samplePos.jointAngles;
          
          // Handle end effector position with various possible property names
          if (samplePos.wp) params.endEffectorPosition = samplePos.wp;
          else if (samplePos.endEffectorPosition) params.endEffectorPosition = samplePos.endEffectorPosition;
          
          // Handle rotation angle if present
          if (samplePos.rzAngle !== undefined) params.rzAngle = samplePos.rzAngle;
          
          // Update with the extracted parameters
          updateParams(params);
        }
      } else if (state.isConnected) {
        // Real mode - fetch from API using the service
        try {
          const groupIndex = state.selectedGroupIndex;
          const posResult = await motionService.groupGetPosition(groupIndex);
          
          if (posResult.success && posResult.data) {
            const { jointPos, worldPos } = posResult.data;
            
            // Assumes motionService data uses the same coordinate system convention as the RobotModel (Y-up).
            // The worldPos data is expected to be in the robot's native coordinate system,
            // which will be transformed to the Three.js scene's coordinate system by the renderer.
            
            // Update with the data from the API
            // Extract parameters in a model-agnostic way
            const params: Record<string, any> = {};
            
            // Handle joint angles
            if (jointPos && jointPos.length > 0) {
              params.jointAngles = jointPos.slice(0, state.modelParams.jointAngles?.length || 3);
            }
            
            // Handle end effector position
            if (worldPos && worldPos.length >= 3) {
              params.endEffectorPosition = new Vector3(...worldPos.slice(0, 3));
            }
            
            // Handle rotation angle if present
            if (worldPos && worldPos.length > 3) {
              params.rzAngle = worldPos[3];
            }
            
            // Update with the extracted parameters
            updateParams(params);
          }
        } catch (error) {
          console.error('Error fetching position data from API:', error);
        }
      } else {
        console.log('Sim3D Store: fetchPositionData - not connected and not in Simulation Mode');
      }
    } catch (error) {
      console.error('Error fetching position data:', error);
    }
  };

  // Start the position update interval
  const startUpdateInterval = () => {
    console.log('Sim3D Store: startUpdateInterval called: ', updateIntervalId);
    if (updateIntervalId === null) {
      // Increase update frequency for smoother animation
      updateIntervalId = window.setInterval(fetchPositionData, UPDATE_INTERVAL); 
    }
  };

  // Stop the position update interval
  const stopUpdateInterval = () => {
    if (updateIntervalId !== null) {
      window.clearInterval(updateIntervalId);
      updateIntervalId = null;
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
    // DEBUG LOG: Check params being passed to updateParams
    console.log('Sim3D Store: updateParams received:', JSON.stringify(newParams));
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
  const startAutoUpdates = () => {
    console.log('Sim3D Store: startAutoUpdates called: ', autoUpdateIntervalId);
      // Start position updates
      startUpdateInterval();
    // Implementation removed as it was unused
  };
  
  /**
   * Stop automatic updates of model parameters
   */
  /**
   * Stop automatic updates of model parameters
   *
   * Note: This function was simplified as the associated startAutoUpdates function
   * was identified as unused in the code analysis review.
   */
  const stopAutoUpdates = () => {
    console.log('Sim3D Store: stopAutoUpdates called: ', autoUpdateIntervalId);
    // Implementation simplified as the auto-update functionality was unused
    if (autoUpdateIntervalId !== null) {
      window.clearInterval(autoUpdateIntervalId);
      autoUpdateIntervalId = null;
    }
  };

  return {
    subscribe,
    
    // Initialize a model with the specified type and optional parameters
    initializeModel,
    
    // Update model parameters
    updateParams,
    
    // Set the robot model
    setRobotModel: (model: RobotModel) => {
      robotModel = model;
    },
    
    // These auto-update functions were identified as unused in code analysis
    // Keeping the API surface unchanged but with no-op implementations
    startAutoUpdates,
    stopAutoUpdates,
    
    // Connect to the robot controller
    connect: async () => {
      console.log('Sim3D Store: connect called');
      try {
        // Initialize network connection using the service
        const initResult = await networkService.initNetwork();
        console.log('Sim3D Store: connect - after initNetwork', initResult);
        if (initResult.success) {
          update(state => ({
            ...state,
            isConnected: true
          }));
          return true;
        }
        return false;
      } catch (error) {
        console.error('Error connecting to robot controller:', error);
        return false;
      }
    },
    
    // Disconnect from the robot controller
    disconnect: () => {
      stopUpdateInterval();
      stopAutoUpdates(); // Also stop auto-updates when disconnecting
      
      update(state => ({
        ...state,
        isConnected: false
      }));
    },
    
    // Toggle simulation mode
    toggleSimulationMode: () => {
      update(state => {
        const newSimMode = !state.isSimulationMode;
        return {
          ...state,
          isSimulationMode: newSimMode
        };
      });
    },
    
    // Set selected group index
    setSelectedGroupIndex: (index: number) => {
      update(state => ({
        ...state,
        selectedGroupIndex: index
      }));
    },
    
    // Reset to default position for the current model
    resetToDefault: async () => {
      const state = get(sim3dStore);
      if (!state.modelType) return;
      
      try {
        // Get an instance of the robot model
        const model = await robotLoader.loadModel(state.modelType);
        
        // Get default parameters from the model instance
        const defaults = model.getDefaultParams();
        
        // Update with default parameters
        updateParams(defaults);
      } catch (error) {
        console.error(`Failed to reset model ${state.modelType} to defaults:`, error);
      }
    }
  };
}

// Create the store
export const sim3dStore = createSim3DStore();

// Derived stores for common properties
export const isConnected = derived(sim3dStore, $store => $store.isConnected);
export const isSimulationMode = derived(sim3dStore, $store => $store.isSimulationMode);
export const isAnimating = derived(sim3dStore, $store => $store.isAnimating);
export const modelType = derived(sim3dStore, $store => $store.modelType);
export const isAutoUpdating = derived(sim3dStore, $store => $store.isAutoUpdating);

// Helper functions to get model-specific parameters
export const getModelParam = <T>(paramName: string, defaultValue: T): T => {
  const state = get(sim3dStore);
  return (state.modelParams[paramName] as T) ?? defaultValue;
};

// Derived stores for commonly used model parameters
export const jointAngles = derived(sim3dStore, $store =>
  $store.modelParams.jointAngles || []);

export const endEffectorPosition = derived(sim3dStore, $store =>
  $store.modelParams.endEffectorPosition || new Vector3());

export const rzAngle = derived(sim3dStore, $store =>
  $store.modelParams.rzAngle || 0);
