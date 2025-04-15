import { writable, derived, get } from 'svelte/store';
import { Vector3 } from 'three';
import type { ARC1000 } from '$lib/robo_models/ARC1000';
import ARCApi from '$lib/api/arc';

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
  
  // Private references
  let apiClient: ARCApi | null = null;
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
    if (!apiClient || !robotModel) return;
    
    try {
      const state = get(sim3dStore);
      
      if (apiClient.simulationMode) {
        // Simulation mode - use sample positions
        const samplePos = robotModel.getNextSamplePosition();
        update(s => ({
          ...s,
          jointAngles: samplePos.jpAngles,
          endEffectorPosition: samplePos.wp,
          rzAngle: samplePos.rzAngle
        }));
      } else {
        // Real mode - fetch from API
        const [jointPos, worldPos] = await apiClient.getRobotPos(state.selectedGroupIndex);
        
        update(s => ({
          ...s,
          jointAngles: jointPos.slice(0, 3),
          endEffectorPosition: new Vector3(...worldPos.slice(0, 3)),
          rzAngle: worldPos[3]
        }));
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
    
    // Set the robot model reference
    setRobotModel: (model: ARC1000) => {
      robotModel = model;
    },
    
    // Connect to the robot controller
    connect: async (ip: string, port: number): Promise<boolean> => {
      try {
        // Create new API client if not exists
        if (!apiClient) {
          apiClient = new ARCApi(ip, port);
        }
        
        const connected = await apiClient.connect();
        
        if (connected) {
          // Initialize network
          await apiClient.initNetwork();
          
          // Update store state
          update(state => ({
            ...state,
            isConnected: true,
            isSimulationMode: apiClient?.simulationMode ?? true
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
    
    // Update robot position from API
    updateRobotPosition: async () => {
      await fetchPositionData();
    },
    
    // Toggle simulation mode
    toggleSimulationMode: () => {
      if (apiClient) {
        update(state => {
          const newSimMode = !state.isSimulationMode;
          apiClient!.simulationMode = newSimMode;
          return {
            ...state,
            isSimulationMode: newSimMode
          };
        });
      }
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

// Create and export the store
export const sim3dStore = createSim3DStore();

// Derived stores for specific state properties
export const isConnected = derived(sim3dStore, $state => $state.isConnected);
export const isSimulationMode = derived(sim3dStore, $state => $state.isSimulationMode);
export const jointAngles = derived(sim3dStore, $state => $state.jointAngles);
export const endEffectorPosition = derived(sim3dStore, $state => $state.endEffectorPosition);
export const rzAngle = derived(sim3dStore, $state => $state.rzAngle);
