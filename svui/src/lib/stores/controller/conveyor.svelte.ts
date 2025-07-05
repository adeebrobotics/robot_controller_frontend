// Controller conveyor store
import { config } from './config.svelte';
import type { Conveyor } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';

// Define UI-specific interface with id field
export interface ConveyorConfig extends Conveyor {
  id: string;
}

// Re-export types
export type { Conveyor };

// Get all conveyors from configuration
export function getConveyors(): ConveyorConfig[] {
  const conveyors = config.configuration()?.conveyors || [];
  return conveyors.map((conveyor, idx) => ({
    ...conveyor,
    id: `conveyor-${idx}`,
  }));
}

// Get a specific conveyor by ID
export function getConveyor(id: string): ConveyorConfig | null {
  const conveyors = getConveyors();
  return conveyors.find(conveyor => conveyor.id === id) || null;
}

// Get conveyor index by ID
export function getConveyorIndex(id: string): number {
  // Extract index from ID (format: conveyor-{index})
  const match = id.match(/^conveyor-(\d+)$/);
  if (!match) {
    logger.error(`Invalid conveyor ID format: ${id}`);
    return -1;
  }
  
  return parseInt(match[1], 10);
}

// Add a new conveyor to the configuration
export function addConveyor(conveyor: Omit<Conveyor, 'id'>) {
  return config.addComponent('conveyors', conveyor);
}

// Update an existing conveyor
export function updateConveyor(conveyor: ConveyorConfig) {
  const index = getConveyorIndex(conveyor.id);
  if (index === -1) {
    logger.error(`Conveyor with ID ${conveyor.id} not found`);
    return false;
  }
  
  // Remove the id field before updating the backend
  const { id, ...conveyorData } = conveyor;
  return config.updateComponent('conveyors', index, conveyorData);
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
  addConveyor,
  updateConveyor,
  removeConveyor,
  removeLastConveyor
};
