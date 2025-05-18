import { get } from 'svelte/store';
import { robotState, type IRobotPos } from '$lib/stores/robotState';
import { isSimulation, isConnected, serverStore } from '$lib/stores/server';
import { sim3dStore, isKinematicAutoUpdateActive, getRobotModel } from '$lib/stores/sim3d';
import { motionService } from '$lib/services/motion.service';
import { robotLoader } from '$lib/services/robot_loader';
import { logger } from '$lib/logger';
import { Vector3, Quaternion } from 'three';
import type { RobotModel } from '$lib/robo_models/interfaces/robot_model';

/**
 * Position Updater Module
 * 
 * This module orchestrates the flow of kinematic data into the robotState store.
 * It does not perform kinematic calculations itself, but rather:
 * - In live mode: Fetches data from the robot controller via motionService
 * - In simulation mode: Gets data from the active RobotModel instance
 */

// Configuration
const UPDATE_INTERVAL = 100; // Update interval in milliseconds

// State
let updateIntervalId: number | null = null;
let isRunning = false;

/**
 * Start the position updater
 * This will begin fetching and updating robot position data at regular intervals
 */
export function startPositionUpdater(): void {
  if (isRunning) return;
  
  logger.info('Starting position updater');
  isRunning = true;
  
  // Start the update interval
  updateIntervalId = window.setInterval(updatePosition, UPDATE_INTERVAL);
}

/**
 * Stop the position updater
 */
export function stopPositionUpdater(): void {
  if (!isRunning) return;
  
  logger.info('Stopping position updater');
  isRunning = false;
  
  // Clear the update interval
  if (updateIntervalId !== null) {
    window.clearInterval(updateIntervalId);
    updateIntervalId = null;
  }
}

/**
 * Update the robot position based on the current mode (simulation or live)
 * This is the core function that fetches data and updates the robotState store
 */
async function updatePosition(): Promise<void> {
  // Check if updates are enabled
  if (!get(isKinematicAutoUpdateActive)) {
    return;
  }
  
  try {
    // Determine the data source based on simulation mode
    if (get(isSimulation)) {
      await updateFromSimulation();
    } else if (get(isConnected)) {
      await updateFromLiveController();
    }
  } catch (error) {
    logger.error('Error updating position:', error);
  }
}

/**
 * Update position data from the simulation model
 */
async function updateFromSimulation(): Promise<void> {
  const state = get(sim3dStore);
  if (!state.modelType) return;
  
  try {
    // Get the robot model instance from the store instead of creating a new one
    // This ensures we use the same model instance that's being rendered
    const robotModel = await getModelInstance();
    
    if (!robotModel) {
      logger.warn('Robot model not available for simulation update');
      return;
    }
    
    // Get the next simulated position
    const samplePos = robotModel.getNextSamplePosition();
    if (!samplePos) return;
    
    // Extract TCP position and orientation
    let position: Vector3;
    let orientation: Quaternion = new Quaternion();
    
    // Handle different property names that might be in the sample position
    if (samplePos.wp) {
      position = samplePos.wp;
    } else if (samplePos.endEffectorPosition) {
      position = samplePos.endEffectorPosition;
    } else {
      // If no position data, can't update
      return;
    }
    
    // Create IRobotPos object
    const robotPos: IRobotPos = {
      tcp: {
        position: {
          x: position.x,
          y: position.y,
          z: position.z
        },
        orientation: {
          x: orientation.x,
          y: orientation.y,
          z: orientation.z,
          w: orientation.w
        }
      },
      timestamp: Date.now()
    };
    
    // Update the robotState store
    robotState.updatePosition(robotPos);
    
  } catch (error) {
    logger.error('Error updating from simulation:', error);
  }
}

// Helper function to get the robot model from the sim3dStore
// We use a wrapper to handle any errors and provide better logging
async function getModelInstance(): Promise<RobotModel | null> {
  try {
    // Use the imported getRobotModel helper
    return await getRobotModel();
  } catch (error) {
    logger.error('Error getting robot model:', error);
    return null;
  }
}

/**
 * Update position data from the live robot controller
 */
async function updateFromLiveController(): Promise<void> {
  const state = get(sim3dStore);
  
  try {
    // Get position data from the motion service
    const groupIndex = state.selectedGroupIndex;
    const posResult = await motionService.groupGetPosition(groupIndex);
    
    if (posResult.success && posResult.data) {
      // Update the server heartbeat timestamp on successful data retrieval
      serverStore.updateHeartbeat();
      
      const { worldPos } = posResult.data;
      
      // Ensure we have valid position data
      if (!worldPos || worldPos.length < 3) return;
      
      // Create position vector
      const position = {
        x: worldPos[0],
        y: worldPos[1],
        z: worldPos[2]
      };
      
      // Create orientation (default to identity quaternion if not available)
      // In a real implementation, this would extract orientation from worldPos if available
      const orientation = {
        x: 0,
        y: 0,
        z: 0,
        w: 1
      };
      
      // Create IRobotPos object
      const robotPos: IRobotPos = {
        tcp: {
          position,
          orientation
        },
        timestamp: Date.now()
      };
      
      // Update the robotState store
      robotState.updatePosition(robotPos);
    }
  } catch (error) {
    logger.error('Error updating from live controller:', error);
  }
}

/**
 * Initialize the position updater
 * This should be called during application startup
 */
export function initPositionUpdater(): void {
  logger.info('Initializing position updater');
  
  // Start the updater if auto-update is enabled
  if (get(isKinematicAutoUpdateActive)) {
    startPositionUpdater();
  }
  
  // Set up a listener for changes to isKinematicAutoUpdateActive
  // Note: In a real implementation, this would use a proper subscription
  // This is a simplified version for demonstration purposes
  const checkAutoUpdateStatus = () => {
    const autoUpdateActive = get(isKinematicAutoUpdateActive);
    
    if (autoUpdateActive && !isRunning) {
      startPositionUpdater();
    } else if (!autoUpdateActive && isRunning) {
      stopPositionUpdater();
    }
  };
  
  // Check status periodically (in a real implementation, use proper store subscription)
  setInterval(checkAutoUpdateStatus, 1000);
}