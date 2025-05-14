import { writable, derived, get } from 'svelte/store';
import type { Vector3, Quaternion } from 'three';

/**
 * Interface for the robot's core kinematic data
 * Focused exclusively on the Tool Center Point (TCP) in world coordinates
 */
export interface IRobotPos {
  tcp: {
    position: { x: number; y: number; z: number }; // Compatible with THREE.Vector3
    orientation: { x: number; y: number; z: number; w: number }; // Compatible with THREE.Quaternion
  };
  timestamp: number;
}

/**
 * Create the robot state store
 * This is the single source of truth for the robot's TCP position and orientation
 */
function createRobotStateStore() {
  // Initialize with null - no position data available initially
  const { subscribe, set, update } = writable<IRobotPos | null>(null);

  return {
    subscribe,
    
    /**
     * Update the robot state with new position data
     * @param newPos The new robot position data
     */
    updatePosition: (newPos: IRobotPos) => {
      update(() => ({
        ...newPos,
        timestamp: newPos.timestamp || Date.now() // Use provided timestamp or current time
      }));
    },
    
    /**
     * Reset the robot state to null
     * Typically used when disconnecting from the robot or stopping simulation
     */
    reset: () => {
      set(null);
    },
    
    /**
     * Helper to convert a THREE.Vector3 and THREE.Quaternion to IRobotPos
     * Useful when working with Three.js objects
     */
    fromThreeJS: (position: Vector3, orientation: Quaternion) => {
      const pos: IRobotPos = {
        tcp: {
          position: { x: position.x, y: position.y, z: position.z },
          orientation: { x: orientation.x, y: orientation.y, z: orientation.z, w: orientation.w }
        },
        timestamp: Date.now()
      };
      update(() => pos);
      return pos;
    }
  };
}

// Create and export the store instance
export const robotState = createRobotStateStore();

// Derived stores for common properties
export const tcpPosition = derived(robotState, $state => 
  $state?.tcp.position || { x: 0, y: 0, z: 0 }
);

export const tcpOrientation = derived(robotState, $state => 
  $state?.tcp.orientation || { x: 0, y: 0, z: 0, w: 1 }
);

export const lastUpdateTimestamp = derived(robotState, $state => 
  $state?.timestamp || 0
);

// Helper function to check if we have valid position data
export const hasValidPosition = derived(robotState, $state => $state !== null);

// Helper function to get the current robot state (non-reactive)
export function getCurrentRobotState(): IRobotPos | null {
  return get(robotState);
}