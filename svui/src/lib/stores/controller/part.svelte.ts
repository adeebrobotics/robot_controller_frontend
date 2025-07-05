// Controller part store
import { config } from './config.svelte';
import type { Part } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';

// Define UI-specific interface with id field
export interface PartConfig extends Part {
  id: string;
}

// Re-export types
export type { Part };

// Get all parts from configuration
export function getParts(): PartConfig[] {
  const parts = config.configuration()?.parts || [];
  return parts.map((part, idx) => ({
    ...part,
    id: `part-${idx}`,
  }));
}

// Get a specific part by ID
export function getPart(id: string): PartConfig | null {
  const parts = getParts();
  return parts.find(part => part.id === id) || null;
}

// Get part index by ID
export function getPartIndex(id: string): number {
  // Extract index from ID (format: part-{index})
  const match = id.match(/^part-(\d+)$/);
  if (!match) {
    logger.error(`Invalid part ID format: ${id}`);
    return -1;
  }
  
  return parseInt(match[1], 10);
}

// Add a new part to the configuration
export function addPart(part: Omit<Part, 'id'>) {
  return config.addComponent('parts', part);
}

// Update an existing part
export function updatePart(part: PartConfig) {
  const index = getPartIndex(part.id);
  if (index === -1) {
    logger.error(`Part with ID ${part.id} not found`);
    return false;
  }
  
  // Remove the id field before updating the backend
  const { id, ...partData } = part;
  return config.updateComponent('parts', index, partData);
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
  addPart,
  updatePart,
  removePart,
  removeLastPart,
};
