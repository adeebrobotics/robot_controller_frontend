// Controller part store
import { config } from './config.svelte';
import type { Part } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';
import { nanoid } from 'nanoid';

// Re-export types
export type { Part };

// Get all parts from configuration with UI-specific IDs
export function getParts(): Part[] {
  const configuration = config.configuration();
  return configuration?.parts || [];
}

// Get a specific part by ID
export function getPart(id: string): Part | null {
  const parts = getParts();
  return parts.find(part => part.id === id) || null;
}

// Get part index by ID
export function getPartIndex(id: string): number {
  const parts = getParts();
  return parts.findIndex(part => part.id === id);
}

// Generate a new part with default values
export function createNewPart(): Part {
  return {
    id: nanoid(6),
    label: 'New Part',
    width: 10,
    length: 10,
    height: 10,
    mass: 0.1,
    inertia_zz: 0.01,
    max_linear_error: 1.0
  };
}

// Add a new part to the configuration
export function addPart(part: Part) {
  return config.addComponent('parts', part);
}

// Update an existing part
export function updatePart(part: Part) {
  const index = getPartIndex(part.id);
  if (index === -1) {
    logger.error(`Part with ID ${part.id} not found`);
    return false;
  }
  
  return config.updateComponent('parts', index, part);
}

// Remove a part by ID
export function removePart(id: string) {
  const index = getPartIndex(id);
  if (index === -1) {
    logger.error(`Invalid part ID: ${id}`);
    return false;
  }
  
  // Note: Currently only supports removing the last part
  // as per the config store implementation
  return config.removeLastComponent('parts');
}

// Remove the last part from the configuration
export function removeLastPart() {
  // Note: This implementation only removes the last part
  // as per the config store implementation
  return config.removeLastComponent('parts');
}

// Export the part store functions as a single object for compatibility
export const part = {
  getParts,
  getPart,
  getPartIndex,
  createNewPart,
  addPart,
  updatePart,
  removePart,
  removeLastPart,
};
