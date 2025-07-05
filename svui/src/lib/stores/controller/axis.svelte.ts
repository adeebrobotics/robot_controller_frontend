// Controller axis store
import { config } from './config.svelte';
import type { Axis } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';

// Define axis interface with id and name fields
export interface AxisConfig extends Axis {
  id: number;
  name: string;
}

// Get all axes from configuration
export function getAxes() {
  const axes = config.configuration()?.axes || [];
  return axes.map((axis, idx) => ({
    name: `Axis ${idx}`,
    ...axis,
    id: idx,
  }));
}

// Get a specific axis by index
export function getAxis(index: number) {
  const axes = getAxes();
  const axis = (index >= 0 && index < axes.length) ? axes[index] : null;
  return {name: `Axis ${index}`, ...axis, id: index};
}

// Add a new axis to the configuration
export function addAxis(axis: Omit<AxisConfig, 'id'>) {
  // Get current axes to determine next ID
  const axes = getAxes();
  const maxId = axes.length > 0 ? Math.max(...axes.map((a) => (a as AxisConfig).id || 0)) : 0;
  const newId = maxId + 1;
  
  // Create new axis with ID
  const newAxis: AxisConfig = {
    id: newId,
    ...axis
  };
  
  const result = config.addComponent('axes', newAxis);
  if (!result) {
    logger.error('Failed to add new axis');
  }
  return result;
}

// Update an existing axis
export function updateAxis(index: number, axisUpdate: Partial<AxisConfig>) {
  // TODO: the partial updates here doesn't match the pattern in Camera which uses the full data.
  const axes = getAxes();
  if (index < 0 || index >= axes.length) {
    logger.error(`Invalid axis index: ${index}`);
    return false;
  }
  
  // Get the current axis and apply updates
  const currentAxis = axes[index];
  const updatedAxis = { ...currentAxis, ...axisUpdate };
  
  const result = config.updateComponent('axes', index, updatedAxis);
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
