// Controller conveyor store
import { config } from './config.svelte';
import type { Conveyor } from '$lib/types/config.types';
import { logger } from '$lib/utils/logger';

import { nanoid } from 'nanoid';

// Define conveyor interface with _uid
export interface ConveyorConfig extends Conveyor {
  _uid?: string;
  end_eff_delay?: number;
}

// Re-export types
export type { Conveyor };

// Get all conveyors from configuration
export function getConveyors(): ConveyorConfig[] {
  const conveyors = config.configuration()?.conveyors || [];
  return conveyors as ConveyorConfig[];
}

// Get a specific conveyor by index or _uid
export function getConveyor(identifier: number | string): ConveyorConfig | null {
  const conveyors = getConveyors();
  if (typeof identifier === 'number') {
    return (identifier >= 0 && identifier < conveyors.length) ? conveyors[identifier] : null;
  }
  return conveyors.find(c => c._uid === identifier) || null;
}

// Get conveyor index by index or _uid
export function getConveyorIndex(identifier: number | string): number {
  if (typeof identifier === 'number') return identifier;
  const conveyors = getConveyors();
  return conveyors.findIndex(c => c._uid === identifier);
}

// Generate a new conveyor with default values and unique _uid
export function createNewConveyor(data?: Partial<ConveyorConfig>): ConveyorConfig {
  return {
    _uid: nanoid(8),
    width: 400,
    length: 1000,
    cam_idx_vec: [],
    pos: [0, 0, 0, 0, 0, 0],
    descend_dist: 10,
    end_eff_delay: 0.1,
    ...data
  };
}

// Add a new conveyor to the configuration (appends to end of array)
export function addConveyor(conveyorData?: Partial<ConveyorConfig>) {
  const newConveyor = createNewConveyor(conveyorData);
  const result = config.addComponent('conveyors', newConveyor);
  if (!result.success) {
    logger.error('Failed to add conveyor:', result.error);
  }
  return result;
}

// Update an existing conveyor by index or _uid
export function updateConveyor(conveyorData: ConveyorConfig, targetIndex?: number) {
  const conveyors = getConveyors();
  let index = targetIndex;
  if (index === undefined && conveyorData._uid) {
    index = conveyors.findIndex(c => c._uid === conveyorData._uid);
  }
  if (index === undefined || index < 0 || index >= conveyors.length) {
    logger.error(`Invalid conveyor index: ${index}`);
    return { success: false, error: `Invalid conveyor index: ${index}` };
  }

  const result = config.updateComponent('conveyors', index, conveyorData);
  if (!result.success) {
    logger.error(`Failed to update conveyor at index ${index}:`, result.error);
  }
  return result;
}

// Check if a conveyor can be safely removed
export function canRemoveConveyor(index?: number) {
  return config.canRemoveComponent('conveyors', index);
}

// Remove a conveyor (defaults to last element matching backend policy)
export function removeConveyor(index?: number) {
  const result = config.removeComponent('conveyors', index);
  if (!result.success) {
    logger.error('Failed to remove conveyor:', result.error);
  }
  return result;
}

// Remove the last conveyor from the configuration
export function removeLastConveyor() {
  return removeConveyor();
}

// Export the conveyor store functions as a single object for compatibility
export const conveyor = {
  getConveyors,
  getConveyor,
  getConveyorIndex,
  createNewConveyor,
  addConveyor,
  updateConveyor,
  canRemoveConveyor,
  removeConveyor,
  removeLastConveyor
};
