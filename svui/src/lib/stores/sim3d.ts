import { writable, derived } from 'svelte/store';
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

// Initialize with default values
//TODO: these seem bogus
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
  
  // Update interval ID
  let updateIntervalId: number | null = null;
  
  return {
    subscribe,
    
    // Set the robot model reference
    setRobotModel: (model: ARC1000) => {
      robotModel = model;
    },
    
    // Connect to the robot controller
    connect: async () => {
      try {
        // Initialize network
        const initResult = await networkService.initNetwork();
        if (!initResult.success) {
          console.error('Failed to initialize network:', initResult.error);
          return false;
        }
        
        // Initialize axes
        const axesResult = await networkService.initAxes();
        if (!axesResult.success) {
          console.error('Failed to initialize axes:', axesResult.error);
          return false;
        }

        // Update store state
        update(state => ({
          ...state,
          isConnected: true
        }));
        
        // Start position updates if not already running
        if (!updateIntervalId && robotModel) {
          updateIntervalId = window.setInterval(async () => {
            if (robotModel) {
              if (initialState.isSimulationMode) {
                // In simulation mode, get sample positions
                const samplePos = robotModel.getNextSamplePosition();
                update(state => ({
                  ...state,
                  jointAngles: samplePos.jpAngles,
                  endEffectorPosition: samplePos.wp,
                  rzAngle: samplePos.rzAngle
                }));
              } else {
                // In real mode, fetch positions from API
                await this.updateRobotPosition();
              }
            }
          }, 5000); // Update every 5 seconds
        }
        
        return true;
      } catch (error) {
        console.error('Error connecting to robot controller:', error);
        return false;
      }
    },
    
    // Disconnect from the robot controller
    disconnect: () => {
      if (updateIntervalId !== null) {
        window.clearInterval(updateIntervalId);
        updateIntervalId = null;
      }
      
      update(state => ({
        ...state,
        isConnected: false
      }));
    },
    
    // Update robot position from API
    updateRobotPosition: async () => {
      if (!robotModel) return;
      
      try {
        // Get current state
        let state: Sim3DState;
        update(s => {
          state = s;
          return s;
        });
        
        if (state.isSimulationMode) {
          // In simulation mode, use sample positions
          const samplePos = robotModel.getNextSamplePosition();
          update(s => ({
            ...s,
            jointAngles: samplePos.jpAngles,
            endEffectorPosition: samplePos.wp,
            rzAngle: samplePos.rzAngle
          }));
        } else {
          // In real mode, fetch from API
          const posResult = await motionService.groupGetPosition(state.selectedGroupIndex);
          if (!posResult.success || !posResult.data) {
            console.error('Failed to get group position:', posResult.error);
            return;
          }

          const { joint_pos, world_pos } = posResult.data;
          
          // Update store with new positions
          update(s => ({
            ...s,
            jointAngles: joint_pos.slice(0, 3),
            endEffectorPosition: new Vector3(...world_pos.slice(0, 3)),
            rzAngle: world_pos[3]
          }));
        }
      } catch (error) {
        console.error('Error updating robot position:', error);
      }
    },
    
    // Toggle simulation mode
    toggleSimulationMode: () => {
      update(state => ({
        ...state,
        isSimulationMode: !state.isSimulationMode
      }));
    },
    
    // Set joint angles manually
    setJointAngles: (angles: number[]) => {
      update(state => ({
        ...state,
        jointAngles: angles
      }));
      
      // Update the robot model if available
      if (robotModel) {
        update(state => {
          robotModel.updatePositions(angles, state.endEffectorPosition, state.rzAngle);
          return state;
        });
      }
    },
    
    // Set end effector position manually
    setEndEffectorPosition: (position: Vector3) => {
      update(state => ({
        ...state,
        endEffectorPosition: position
      }));
      
      // Update the robot model if available
      if (robotModel) {
        update(state => {
          robotModel.updatePositions(state.jointAngles, position, state.rzAngle);
          return state;
        });
      }
    },
    
    // Set RZ angle manually
    setRzAngle: (angle: number) => {
      update(state => ({
        ...state,
        rzAngle: angle
      }));
      
      // Update the robot model if available
      if (robotModel) {
        update(state => {
          robotModel.updatePositions(state.jointAngles, state.endEffectorPosition, angle);
          return state;
        });
      }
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
        
        robotModel.updatePositions(defaultPos.jpAngles, defaultPos.wp, defaultPos.rzAngle);
      }
    }
  };
}

// Create and export the store
export const sim3dStore = createSim3DStore();

// Derived stores for specific state properties
export const isConnected = derived(sim3dStore, $state => $state.isConnected);
export const isSimulationMode = derived(sim3dStore, $state => $state.isSimulationMode);
export const isAnimating = derived(sim3dStore, $state => $state.isAnimating);
export const jointAngles = derived(sim3dStore, $state => $state.jointAngles);
export const endEffectorPosition = derived(sim3dStore, $state => $state.endEffectorPosition);
export const rzAngle = derived(sim3dStore, $state => $state.rzAngle);
