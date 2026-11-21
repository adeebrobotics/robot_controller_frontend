// Controller axis store
import { config } from './config.svelte';
import type { Axis } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';

import { nanoid } from 'nanoid';

// Define axis interface with _uid
export interface AxisConfig extends Axis {
  _uid?: string;
  name?: string;
}

// Get all axes from configuration
export function getAxes(): AxisConfig[] {
  const axes = config.configuration()?.axes || [];
  return axes as AxisConfig[];
}

// Get a specific axis by index or _uid
export function getAxis(identifier: number | string): AxisConfig | null {
  const axes = getAxes();
  if (typeof identifier === 'number') {
    return (identifier >= 0 && identifier < axes.length) ? axes[identifier] : null;
  }
  return axes.find(a => a._uid === identifier) || null;
}

// Helper to format axis name from index
export function getAxisName(index: number): string {
  return `Axis ${index}`;
}

// Create a new axis with default values and unique _uid
export function createNewAxis(axisData?: Partial<AxisConfig>): AxisConfig {
  const axes = getAxes();
  return {
    _uid: nanoid(8),
    enco_offst: 0,
    gear_ratio: 1,
    slv_idx: axes.length,
    linear: false,
    ...axisData
  };
}

// Add a new axis to the configuration (appends to end of array)
export function addAxis(axisData?: Partial<AxisConfig>) {
  const newAxis = createNewAxis(axisData);
  const result = config.addComponent('axes', newAxis);
  if (!result.success) {
    logger.error('Failed to add new axis:', result.error);
  }
  return result;
}

// Update an existing axis by index or _uid
export function updateAxis(axisData: AxisConfig, targetIndex?: number) {
  const axes = getAxes();
  let index = targetIndex;
  if (index === undefined && axisData._uid) {
    index = axes.findIndex(a => a._uid === axisData._uid);
  }
  
  if (index === undefined || index < 0 || index >= axes.length) {
    logger.error(`Invalid axis index: ${index}`);
    return { success: false, error: `Invalid axis index: ${index}` };
  }
  
  const result = config.updateComponent('axes', index, axisData);
  if (!result.success) {
    logger.error(`Failed to update axis at index ${index}:`, result.error);
  }
  return result;
}

// Check if an axis can be safely removed
export function canRemoveAxis(index?: number) {
  return config.canRemoveComponent('axes', index);
}

// Remove an axis (defaults to last element matching backend policy)
export function removeAxis(index?: number) {
  const result = config.removeComponent('axes', index);
  if (!result.success) {
    logger.error('Failed to remove axis:', result.error);
  }
  return result;
}

// Remove the last axis from the configuration
export function removeLastAxis() {
  return removeAxis();
}

// Export the axis store functions as a single object for compatibility
export const axis = {
  getAxes,
  getAxis,
  createNewAxis,
  addAxis,
  updateAxis,
  canRemoveAxis,
  removeAxis,
  removeLastAxis
};
