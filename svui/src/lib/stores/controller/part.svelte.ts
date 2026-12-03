// Controller part store
import { config } from './config.svelte';
import type { Part } from '$lib/types/config.types';
import { logger } from '$lib/utils/logger';

import { nanoid } from 'nanoid';

// Define part interface with _uid
export interface PartConfig extends Part {
  _uid?: string;
}

// Re-export types
export type { Part };

// Get all parts from configuration
export function getParts(): PartConfig[] {
  const configuration = config.configuration();
  return (configuration?.parts || []) as PartConfig[];
}

// Get a specific part by index or _uid
export function getPart(identifier: number | string): PartConfig | null {
  const parts = getParts();
  if (typeof identifier === 'number') {
    return (identifier >= 0 && identifier < parts.length) ? parts[identifier] : null;
  }
  return parts.find(p => p._uid === identifier) || null;
}

// Get part index by index or _uid
export function getPartIndex(identifier: number | string): number {
  if (typeof identifier === 'number') return identifier;
  const parts = getParts();
  return parts.findIndex(p => p._uid === identifier);
}

// Generate a new part with default values and unique _uid
export function createNewPart(data?: Partial<PartConfig>): PartConfig {
  return {
    _uid: nanoid(8),
    label: '',
    width: 10,
    length: 10,
    height: 10,
    mass: 0.1,
    inertia_zz: 0.01,
    max_linear_error: 1.0,
    part_type: 'Rectangular',
    low_contrast: false,
    ...data
  };
}

// Add a new part to the configuration (appends to end of array)
export function addPart(partData?: Partial<PartConfig>) {
  const newPart = createNewPart(partData);
  const result = config.addComponent('parts', newPart);
  if (!result.success) {
    logger.error('Failed to add part:', result.error);
  }
  return result;
}

// Update an existing part by index or _uid
export function updatePart(partData: PartConfig, targetIndex?: number) {
  const parts = getParts();
  let index = targetIndex;
  if (index === undefined && partData._uid) {
    index = parts.findIndex(p => p._uid === partData._uid);
  }
  if (index === undefined || index < 0 || index >= parts.length) {
    logger.error(`Invalid part index: ${index}`);
    return { success: false, error: `Invalid part index: ${index}` };
  }
  
  const result = config.updateComponent('parts', index, partData);
  if (!result.success) {
    logger.error(`Failed to update part at index ${index}:`, result.error);
  }
  return result;
}

// Check if a part can be safely removed
export function canRemovePart(index?: number) {
  return config.canRemoveComponent('parts', index);
}

// Remove a part (defaults to last element matching backend policy)
export function removePart(index?: number) {
  const result = config.removeComponent('parts', index);
  if (!result.success) {
    logger.error('Failed to remove part:', result.error);
  }
  return result;
}

// Remove the last part from the configuration
export function removeLastPart() {
  return removePart();
}

// Export the part store functions as a single object for compatibility
export const part = {
  getParts,
  getPart,
  getPartIndex,
  createNewPart,
  addPart,
  updatePart,
  canRemovePart,
  removePart,
  removeLastPart,
};
