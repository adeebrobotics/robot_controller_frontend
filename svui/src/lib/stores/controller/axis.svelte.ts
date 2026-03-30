// Controller axis store
import { config } from './config.svelte';
import type { Axis } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';

// Define axis interface with id and name fields
export interface AxisConfig extends Axis {
  id: number;
  name: string;
}

// Get all axes from configuration (IDs already injected by config store)
export function getAxes(): AxisConfig[] {
  const axes = config.configuration()?.axes || [];
  return axes as AxisConfig[];
}

// Get a specific axis by index
export function getAxis(index: number): AxisConfig | null {
  const axes = getAxes();
  return (index >= 0 && index < axes.length) ? axes[index] : null;
}

// Create a new axis with ID (used when adding new axes)
export function createNewAxis(axisData: Omit<AxisConfig, 'id' | 'name'>): AxisConfig {
  const axes = getAxes();
  const newId = axes.length; // New ID is the next array index
  
  return {
    id: newId,
    name: `Axis ${newId}`,
    ...axisData
  };
}

// Add a new axis to the configuration
export function addAxis(axis: Omit<AxisConfig, 'id' | 'name'>) {
  const newAxis = createNewAxis(axis);
  const result = config.addComponent('axes', newAxis);
  if (!result) {
    logger.error('Failed to add new axis');
  }
  return result;
}

// Update an existing axis by ID
export function updateAxis(axis: AxisConfig) {
  const index = axis.idx;
  const axes = getAxes();
  
if (index === undefined || index < 0 || index >= axes.length) {
    logger.error(`Invalid axis index: ${index}`);
    return false;
  }
  
  const result = config.updateComponent('axes', index, axis);
  if (!result) {
    logger.error(`Failed to update axis at index ${index}`);
  }
  return result;
}

// Remove an axis from the configuration
export function removeLastAxis() {
  // Note: This only removes the last axis, as per the config store implementation
  const result = config.removeLastComponent('axes');
  if (!result) {
    logger.error('Failed to remove axis');
  }
  return result;
}

// Export the axis store functions as a single object for compatibility
export const axis = {
  getAxes,
  getAxis,
  addAxis,
  updateAxis,
  removeLastAxis
};
