/**
 * RoboViz Position Store
 * Manages robot position tracking and updates
 */
import { logger } from '$lib/utils/logger';
import type { RobotPartOrientations } from '$lib/robo_models/interfaces/robot_model';
import type { PositionData } from './types';
import { calculatePartOrientations } from './utils.svelte';
import { model } from './model.svelte';
import { get } from 'svelte/store';
import { motionServiceProvider } from '$lib/stores/system/services';
import { isSimulationMode } from '$lib/stores/system/simulation.svelte';
import { getUpdateIntervals } from '$lib/config/intervals';

// Get intervals from centralized config (set at init, doesn't change during runtime)
const intervals = getUpdateIntervals();
const UPDATE_INTERVAL = intervals.position;
const POSITION_UPDATE_THRESHOLD = intervals.positionThreshold;

/**
 * Create the position store
 */
export function createPositionStore() {
  // Private reactive state
  let _currentPosition = $state<PositionData | null>(null);
  let _selectedGroupIndex = $state<number>(0);
  
  // Private variables (not reactive)
  let positionTrackingInterval: number | null = null;
  let lastPositionUpdateTime = 0; // Track last successful position update
  let pendingPositionRequest = false; // Prevent duplicate API calls
  
  // Computed state
  const _partOrientations = $derived(
    calculatePartOrientations(model.currentModel(), _currentPosition)
  );
  
  // Computed coordinates from current model
  const _coordinates = $derived(() => {
    const currentModel = model.currentModel();
    if (!currentModel || !_currentPosition) return null;
    
    return currentModel.getCoordinates(_currentPosition);
  });
  
  /**
   * Update the current position
   */
  function updatePosition(position: PositionData): void {
    const currentModel = model.currentModel();
    
    if (!currentModel) {
      logger.warn('Cannot update position: No model loaded');
      return;
    }
    
    if (!currentModel.validatePosition(position)) {
      logger.warn('Invalid position data for current model');
      return;
    }
    
    _currentPosition = position;
    logger.debug('Position updated');
  }
  
  /**
   * Set the selected group index
   */
  function setSelectedGroupIndex(index: number): void {
    _selectedGroupIndex = index;
    logger.debug(`Selected group index set to: ${index}`);
  }
  
  /**
   * Start position tracking
   * This will periodically update the position based on the mode:
   * - Simulation mode: Use model's sample positions
   * - Connected mode: Get real positions from server via motion service
   */
  function startPositionTracking(): void {
    // Don't start if already tracking
    logger.info("startPositionTracking: Starting position tracking")
    if (positionTrackingInterval) return;
    
    // Reset tracking state to ensure first update happens immediately
    lastPositionUpdateTime = 0;
    pendingPositionRequest = false;
    
    // Only start if we have a model
    const currentModel = model.currentModel();
    if (!currentModel) {
      logger.warn('Cannot start position tracking: No model loaded');
      return;
    }
    
    // Start the interval to update position periodically
    positionTrackingInterval = setInterval(async () => {
      try {
        const currentModel = model.currentModel();
        if (!currentModel) return;
        
        if (isSimulationMode()) {
          // ✅ Simulation mode: Use sample positions from model
          const samplePosition = currentModel.getNextSamplePosition();
          if (samplePosition) {
            updatePosition(samplePosition);
            lastPositionUpdateTime = Date.now();
          }
        } else {
          // ✅ Connected mode: Smart position updates with timing logic
          const now = Date.now();
          
          // Only request if within threshold AND no pending request
          if ((now - lastPositionUpdateTime) > POSITION_UPDATE_THRESHOLD && !pendingPositionRequest) {
            pendingPositionRequest = true;
            logger.debug(`Requesting position from server for group ${_selectedGroupIndex}`);
            try {
              const motionService = get(motionServiceProvider);
              const response = await motionService.groupGetPosition(_selectedGroupIndex);
              
              if (response.success && response.data) {
                // Only update if timestamp is newer than current position
                if (!_currentPosition || response.data.timestamp > _currentPosition.timestamp) {
                  updatePosition(response.data);
                  lastPositionUpdateTime = response.data.timestamp;
                  logger.debug(`Position updated with timestamp: ${response.data.timestamp}`);
                } else {
                  logger.debug(`Skipped position update - timestamp not newer: ${response.data.timestamp} <= ${_currentPosition.timestamp}`);
                }
              } else {
                logger.warn('Failed to get position from server:', response.error);
              }
            } finally {
              pendingPositionRequest = false;
            }
          }
        }
      } catch (error) {
        pendingPositionRequest = false;
        logger.error('Failed to update position:', error);
      }
    }, UPDATE_INTERVAL) as unknown as number;
    
    logger.info(`Position tracking started - Mode: ${isSimulationMode() ? 'Simulation' : 'Connected'}`);
  }
  
  /**
   * Stop position tracking
   */
  function stopPositionTracking(): void {
    if (positionTrackingInterval) {
      clearInterval(positionTrackingInterval);
      positionTrackingInterval = null;
      
      // Reset tracking state
      lastPositionUpdateTime = 0;
      pendingPositionRequest = false;
      
      logger.info('Position tracking stopped');
    }
  }
  
  /**
   * Apply default position from the model
   */
  function applyDefaultPosition(): void {
    const currentModel = model.currentModel();
    if (!currentModel) return;
    
    const defaultPosition = currentModel.getDefaultPosition();
    if (defaultPosition) {
      updatePosition(defaultPosition);
      logger.debug('Applied default position');
    }
  }
  
  // Return the public API
  return {
    // Readonly state exports
    currentPosition: () => _currentPosition,
    selectedGroupIndex: () => _selectedGroupIndex,
    partOrientations: () => _partOrientations,
    coordinates: () => _coordinates,  // Convenience accessor for model-based coordinates
    
    // Methods
    updatePosition,
    setSelectedGroupIndex,
    startPositionTracking,
    stopPositionTracking,
    applyDefaultPosition
  };
}

// Create and export the position store instance
export const position = createPositionStore();

logger.debug('RoboViz position store created');
