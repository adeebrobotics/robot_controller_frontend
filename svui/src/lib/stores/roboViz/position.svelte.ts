/**
 * RoboViz Position Store
 * Manages robot position tracking and updates
 */
import { logger } from '$lib/utils/logger';
import type { RobotPartOrientations } from '$lib/robo_models/interfaces/robot_model';
import type { PositionData } from './types';
import { calculatePartOrientations, validatePosition } from './utils.svelte';
import { model } from './model.svelte';

// Position tracking interval in milliseconds
const UPDATE_INTERVAL = 100;

/**
 * Create the position store
 */
export function createPositionStore() {
  // Private reactive state
  let _currentPosition = $state<PositionData | null>(null);
  let _selectedGroupIndex = $state<number>(0);
  
  // Private variables (not reactive)
  let positionTrackingInterval: number | null = null;
  
  // Computed state
  const _partOrientations = $derived(
    calculatePartOrientations(model.currentModel(), _currentPosition)
  );
  
  /**
   * Update the current position
   */
  function updatePosition(position: PositionData): void {
    if (!validatePosition(position)) return;
    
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
   * This will periodically update the position based on the model's next sample position
   */
  function startPositionTracking(): void {
    // Don't start if already tracking
    if (positionTrackingInterval) return;
    
    // Only start if we have a model
    const currentModel = model.currentModel();
    if (!currentModel) {
      logger.warn('Cannot start position tracking: No model loaded');
      return;
    }
    
    // Start the interval to update position periodically
    positionTrackingInterval = setInterval(() => {
      try {
        const currentModel = model.currentModel();
        
        if (currentModel) {
          const samplePosition = currentModel.getNextSamplePosition();
          if (samplePosition) {
            updatePosition(samplePosition);
          }
        }
      } catch (error) {
        logger.error('Failed to update position:', error);
      }
    }, UPDATE_INTERVAL);
    
    logger.info('Position tracking started');
  }
  
  /**
   * Stop position tracking
   */
  function stopPositionTracking(): void {
    if (positionTrackingInterval) {
      clearInterval(positionTrackingInterval);
      positionTrackingInterval = null;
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
