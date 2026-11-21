// Controller cycle store
import { config } from './config.svelte';
import type { Cycle } from '$lib/types/controller.types';
import { CycleType } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';

import { nanoid } from 'nanoid';

// Define cycle interface with _uid
export interface CycleConfig extends Cycle {
  _uid?: string;
}

// Re-export types
export { CycleType };
export type { Cycle };

// Get all cycles from configuration
export function getCycles(): CycleConfig[] {
  const cycles = config.configuration()?.cycles || [];
  return cycles as CycleConfig[];
}

// Get a specific cycle by index or _uid
export function getCycle(identifier: number | string): CycleConfig | null {
  const cycles = getCycles();
  if (typeof identifier === 'number') {
    return (identifier >= 0 && identifier < cycles.length) ? cycles[identifier] : null;
  }
  return cycles.find(c => c._uid === identifier) || null;
}

// Get cycle index by index or _uid
export function getCycleIndex(identifier: number | string): number {
  if (typeof identifier === 'number') return identifier;
  const cycles = getCycles();
  return cycles.findIndex(c => c._uid === identifier);
}

// Generate a new cycle with default values and unique _uid
export function createNewCycle(data?: Partial<CycleConfig>): CycleConfig {
  return {
    _uid: nanoid(8),
    grp_idx: 0,
    cnv_idx: 0,
    cnt_idx: 0,
    prt_idx: 0,
    prcn: 100,
    cnv_pickup_timeout: 5.0,
    cnv_spd: 100,
    cycle_type: CycleType.CNV_TO_CNT,
    start_signal: {
      axs_idx: 0,
      bit_off: 0,
      delay: 0
    },
    done_signal: {
      axs_idx: 0,
      bit_off: 0,
      delay: 0
    },
    ...data
  };
}

// Add a new cycle to the configuration (appends to end of array)
export function addCycle(cycleData?: Partial<CycleConfig>) {
  const newCycle = createNewCycle(cycleData);
  const result = config.addComponent('cycles', newCycle);
  if (!result.success) {
    logger.error('Failed to add cycle:', result.error);
  }
  return result;
}

// Update an existing cycle by index or _uid
export function updateCycle(cycleData: CycleConfig, targetIndex?: number) {
  const cycles = getCycles();
  let index = targetIndex;
  if (index === undefined && cycleData._uid) {
    index = cycles.findIndex(c => c._uid === cycleData._uid);
  }
  if (index === undefined || index < 0 || index >= cycles.length) {
    logger.error(`Invalid cycle index: ${index}`);
    return { success: false, error: `Invalid cycle index: ${index}` };
  }

  const result = config.updateComponent('cycles', index, cycleData);
  if (!result.success) {
    logger.error(`Failed to update cycle at index ${index}:`, result.error);
  }
  return result;
}

// Check if a cycle can be safely removed
export function canRemoveCycle(index?: number) {
  return config.canRemoveComponent('cycles', index);
}

// Remove a cycle (defaults to last element matching backend policy)
export function removeCycle(index?: number) {
  const result = config.removeComponent('cycles', index);
  if (!result.success) {
    logger.error('Failed to remove cycle:', result.error);
  }
  return result;
}

// Remove the last cycle from the configuration
export function removeLastCycle() {
  return removeCycle();
}

// Export all cycle functions in one object
export const cycle = {
  getCycles,
  getCycle,
  getCycleIndex,
  createNewCycle,
  addCycle,
  updateCycle,
  canRemoveCycle,
  removeCycle,
  removeLastCycle
};