// Controller conveyor store
import { config } from './config.svelte';
import type { Conveyor } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';
import { nanoid } from 'nanoid';

// Re-export types
export type { Conveyor };

// Get all conveyors from configuration
export function getConveyors(): Conveyor[] {
  const conveyors = config.configuration()?.conveyors || [];
  return conveyors;
}

// Get a specific conveyor by ID
export function getConveyor(id: string): Conveyor | null {
  const conveyors = getConveyors();
  return conveyors.find(conveyor => conveyor.id === id) || null;
}

// Get conveyor index by ID
export function getConveyorIndex(id: string): number {
  const conveyors = getConveyors();
  return conveyors.findIndex(conveyor => conveyor.id === id);
}

// Generate a new conveyor with default values
export function createNewConveyor(): Conveyor {
  return {
    id: nanoid(6),
    width: 100,
    length: 200,
    cam_idx_vec: [],
    pos: [0, 0, 0, 0, 0, 0],
    descend_dist: 10,
    end_eff_delay: 0.5
  };
}

// Add a new conveyor to the configuration
export function addConveyor(conveyor: Conveyor) {
  return config.addComponent('conveyors', conveyor);
}

// Update an existing conveyor
export function updateConveyor(conveyor: Conveyor) {
  const index = getConveyorIndex(conveyor.id);
  if (index === -1) {
    logger.error(`Conveyor with ID ${conveyor.id} not found`);
    return false;
  }
  
  return config.updateComponent('conveyors', index, conveyor);
}

// Remove a conveyor by ID
export function removeConveyor(id: string) {
  const index = getConveyorIndex(id);
  if (index === -1) {
    logger.error(`Invalid conveyor ID: ${id}`);
    return false;
  }
  
  // Note: Currently only supports removing the last conveyor
  // as per the config store implementation
  return config.removeLastComponent('conveyors');
}

// Remove the last conveyor from the configuration
export function removeLastConveyor() {
  // Note: This implementation only removes the last conveyor
  // as per the config store implementation
  return config.removeLastComponent('conveyors');
}

// Export the conveyor store functions as a single object for compatibility
export const conveyor = {
  getConveyors,
  getConveyor,
  getConveyorIndex,
  createNewConveyor,
  addConveyor,
  updateConveyor,
  removeConveyor,
  removeLastConveyor
};
