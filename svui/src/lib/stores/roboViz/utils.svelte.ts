/**
 * RoboViz Utils
 * Utility functions for robot visualization
 */
import { logger } from '$lib/utils/logger';
import type { RobotModel, RobotPartOrientations } from '$lib/robo_models/interfaces/robot_model';
import type { PositionData } from './types';

/**
 * Calculate part orientations based on the current model and position
 */
export function calculatePartOrientations(
  model: RobotModel | null, 
  position: PositionData | null
): RobotPartOrientations | null {
  if (!model || !position) return null;
  
  try {
    // Calculate part orientations based on the current model and position
    const orientations = model.getPartOrientations(position);
    return orientations;
  } catch (error) {
    logger.error('Error calculating part orientations:', error);
    return null;
  }
}

/**
 * Safely dispose a robot model
 */
export function safelyDisposeModel(model: RobotModel | null): void {
  if (!model) return;
  
  try {
    model.dispose();
    logger.info('Model disposed successfully');
  } catch (error) {
    logger.error('Error disposing model:', error);
  }
}

/**
 * Validate position data
 */
export function validatePosition(position: PositionData | null): boolean {
  if (!position) {
    logger.warn('Invalid position: null or undefined');
    return false;
  }
  
  return true;
}

logger.debug('RoboViz utils module loaded');
