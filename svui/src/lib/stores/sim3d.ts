import { writable, derived, get } from 'svelte/store';
import { Vector3 } from 'three';
import type { ARC1000 } from '$lib/robo_models/ARC1000';
import { networkService } from '$lib/services/network.service';
import { motionService } from '$lib/services/motion.service';

interface Sim3DState {
  isConnected: boolean;
  isSimulationMode: boolean;
  isAnimating: boolean;
  jointAngles: number[];
  endEffectorPosition: Vector3;
  rzAngle: number;
  selectedGroupIndex: number;
}

// Default initial values for the simulation
// TODO: The default angles and eepos must be changed
const initialState: Sim3DState = {
  isConnected: false,
  isSimulationMode: true,
  isAnimating: false,
  jointAngles: [0, 0, 0],
  endEffectorPosition: new Vector3(0, 0, -0.5),
  rzAngle: 0,
  selectedGroupIndex: 0
};

function createSim3DStore() {
  const { subscribe, set, update } = writable<Sim3DState>(initialState);
  
  // Reference to the robot model
  let robotModel: ARC1000 | null = null;
  let updateIntervalId: number | null = null;
  
  // Helper function to update robot model positions
  const updateRobotModelPositions = (
    angles: number[] = get(sim3dStore).jointAngles,
    position: Vector3 = get(sim3dStore).endEffectorPosition,
    rzAngle: number = get(sim3dStore).rzAngle
  ) => {
    if (robotModel) {
      robotModel.updatePositions(angles, position, rzAngle);
    }
  };

  // Helper function to fetch and update position data
  const fetchPositionData = async () => {
    if (!robotModel) return;
    
    try {
      const state = get(sim3dStore);
      
      if (state.isSimulationMode) {
        // Simulation mode - use sample positions
        const samplePos = robotModel.getNextSamplePosition();
        update(s => ({
          ...s,
          jointAngles: samplePos.jpAngles,
          endEffectorPosition: samplePos.wp,
          rzAngle: samplePos.rzAngle
        }));
      } else {
        // Real mode - fetch from API using the service
        try {
          const groupIndex = state.selectedGroupIndex;
          const posResult = await motionService.groupGetPosition(groupIndex);
          
          if (posResult.success && posResult.data) {
            const { jointPos, worldPos } = posResult.data;
            
            update(s => ({
              ...s,
              jointAngles: jointPos.slice(0, 3),
              endEffectorPosition: new Vector3(...worldPos.slice(0, 3)),
              rzAngle: worldPos[3]
            }));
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
  
  return {
    subscribe,
    
    // Set the robot model
    setRobotModel: (model: ARC1000) => {
      robotModel = model;
    },
    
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
    
    // Set joint angles manually
    setJointAngles: (angles: number[]) => {
      update(state => ({
        ...state,
        jointAngles: angles
      }));
      
      updateRobotModelPositions(angles);
    },
    
    // Set end effector position manually
    setEndEffectorPosition: (position: Vector3) => {
      update(state => ({
        ...state,
        endEffectorPosition: position
      }));
      
      updateRobotModelPositions(undefined, position);
    },
    
    // Set RZ angle manually
    setRzAngle: (angle: number) => {
      update(state => ({
        ...state,
        rzAngle: angle
      }));
      
      updateRobotModelPositions(undefined, undefined, angle);
    },
    
    // Set selected group index
    setSelectedGroupIndex: (index: number) => {
      update(state => ({
        ...state,
        selectedGroupIndex: index
      }));
    },
    
    // Reset to default position
    resetToDefault: () => {
      if (robotModel) {
        const defaultPos = robotModel.getSamplePosition(0);
        
        update(state => ({
          ...state,
          jointAngles: defaultPos.jpAngles,
          endEffectorPosition: defaultPos.wp,
          rzAngle: defaultPos.rzAngle
        }));
        
        updateRobotModelPositions(defaultPos.jpAngles, defaultPos.wp, defaultPos.rzAngle);
      }
    }
  };
}

// Create the store
export const sim3dStore = createSim3DStore();

// Derived stores for specific properties
export const jointAngles = derived(sim3dStore, $store => $store.jointAngles);
export const endEffectorPosition = derived(sim3dStore, $store => $store.endEffectorPosition);
export const rzAngle = derived(sim3dStore, $store => $store.rzAngle);

// Add back the missing exports that were removed during the merge
export const isConnected = derived(sim3dStore, $store => $store.isConnected);
export const isSimulationMode = derived(sim3dStore, $store => $store.isSimulationMode);
export const isAnimating = derived(sim3dStore, $store => $store.isAnimating);
