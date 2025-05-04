import { writable, derived, get } from 'svelte/store';
import { Vector3 } from 'three';
import type { RobotModel, RobotState } from '$lib/robo_models/interfaces/robot_model';
import { networkService } from '$lib/services/network.service';
import { motionService } from '$lib/services/motion.service';
import { robotLoader } from '$lib/services/robot_loader';
import type { RobotModelType } from '$lib/services/robot_loader';
import type { ARC1000State } from '$lib/robo_models/ARC1000/ARC1000_types';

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
  const fetchLatestRobotParams = async (modelType: string): Promise<Record<string, any>> => {
    // For demonstration purposes, we'll return mock data based on the model type
    if (modelType === 'ARC1000') {
      // Generate some random variations for the joint angles
      const state = get(sim3dStore);
      const currentJointAngles = state.modelParams.jointAngles || [0, 0, 0];
      
      // Create small random variations to the current joint angles
      const newJointAngles = currentJointAngles.map((angle: number) => {
        const variation = (Math.random() - 0.5) * 0.1; // Small random change
        return angle + variation;
      });
      
      // Calculate a new end effector position (in a real scenario, this would come from the API)
      // For simplicity, we're just adding small random variations
      const currentPosition = state.modelParams.endEffectorPosition || new Vector3(0, 0, -0.5);
      const newPosition = new Vector3(
        currentPosition.x + (Math.random() - 0.5) * 0.05,
        currentPosition.y + (Math.random() - 0.5) * 0.05,
        currentPosition.z + (Math.random() - 0.5) * 0.05
      );
      
      // Return the mock data
      return {
        jointAngles: newJointAngles,
        endEffectorPosition: newPosition,
        rzAngle: (state.modelParams.rzAngle || 0) + (Math.random() - 0.5) * 0.1
      };
    }
    
    // Default empty response for unsupported models
    return {};
  };
  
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
    if (!robotModel) return;
    
    try {
      const state = get(sim3dStore);
      
      if (state.isSimulationMode) {
        // Simulation mode - use sample positions
        // This would need to be adapted for each model type
        if (state.modelType === 'ARC1000') {
          // For ARC1000, we use the existing sample position logic
          // In a real implementation, this would be handled by the model itself
          const samplePos = (robotModel as any).getNextSamplePosition?.();
          if (samplePos) {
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
        }
        // Add cases for other model types as needed
      } else {
        // Real mode - fetch from API using the service
        try {
          const groupIndex = state.selectedGroupIndex;
          const posResult = await motionService.groupGetPosition(groupIndex);
          
          if (posResult.success && posResult.data) {
            const { jointPos, worldPos } = posResult.data;
            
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
      }
    } catch (error) {
      console.error('Error fetching position data:', error);
    }
  };

  // Start the position update interval
  const startUpdateInterval = () => {
    if (updateIntervalId === null && robotModel) {
      updateIntervalId = window.setInterval(fetchPositionData, 5000);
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
      
      console.log(`Initialized model ${modelType} with parameters:`, mergedParams);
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
    
    // Update the visual representation
    updateRobotModelPositions();
  };

  /**
   * Start automatic updates of model parameters
   * This simulates fetching data from an external source at regular intervals
   */
  const startAutoUpdates = () => {
    const state = get(sim3dStore);
    
    // Only start if we have a model type and aren't already updating
    if (state.modelType && !state.isAutoUpdating && autoUpdateIntervalId === null) {
      // Set the auto-updating flag
      update(state => ({
        ...state,
        isAutoUpdating: true
      }));
      
      // Start the interval to fetch and update parameters
      autoUpdateIntervalId = window.setInterval(async () => {
        try {
          // Get the current state inside the interval to ensure we have the latest
          const currentState = get(sim3dStore);
          if (!currentState.modelType) return;
          
          // Fetch the latest parameters
          const newParams = await fetchLatestRobotParams(currentState.modelType);
          
          // Update the store with the new parameters
          updateParams(newParams);
        } catch (error) {
          console.error('Error in auto-update interval:', error);
        }
      }, 250); // Update every 250ms
      
      console.log('Started automatic updates');
    }
  };
  
  /**
   * Stop automatic updates of model parameters
   */
  const stopAutoUpdates = () => {
    // Clear the interval if it exists
    if (autoUpdateIntervalId !== null) {
      window.clearInterval(autoUpdateIntervalId);
      autoUpdateIntervalId = null;
      
      // Update the state
      update(state => ({
        ...state,
        isAutoUpdating: false
      }));
      
      console.log('Stopped automatic updates');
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
    
    // Start automatic updates of model parameters
    startAutoUpdates,
    
    // Stop automatic updates of model parameters
    stopAutoUpdates,
    
    // Connect to the robot controller
    connect: async () => {
      try {
        // Initialize network connection using the service
        const initResult = await networkService.initNetwork();
        
        if (initResult.success) {
          update(state => ({
            ...state,
            isConnected: true
          }));
          
          // Start position updates
          startUpdateInterval();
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
