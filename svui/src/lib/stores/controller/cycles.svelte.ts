// Controller cycle store
import { config } from './config.svelte';
import type { Cycle } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';
import { nanoid } from 'nanoid';

// Re-export types
export type { Cycle };

// Get all cycles from configuration
export function getCycles(): Cycle[] {
  const cycles = config.configuration()?.cycles || [];
  return cycles;
}

// Get a specific cycle by ID
export function getCycle(id: string): Cycle | null {
  const cycles = getCycles();
  return cycles.find(cycle => cycle.id === id) || null;
}

// Get cycle index by ID
export function getCycleIndex(id: string): number {
  const cycles = getCycles();
  return cycles.findIndex(cycle => cycle.id === id);
}

// Generate a new cycle with default values
export function createNewCycle(): Cycle {
  return {
    id: nanoid(6),
    grp_idx: 0,
    cnv_idx: 0,
    cnt_idx: 0,
    prt_idx: 0,
    prcn: 100,
    cnv_pickup_timeout: 5.0,
    cnv_spd: 100,
    cycle_type: 'CnvToCnt',
    start_signal: {
      axs_idx: 0,
      bit_off: 0,
      delay: 0
    },
    done_signal: {
      axs_idx: 0,
      bit_off: 0,
      delay: 0
    }
  };
}

// Add a new cycle to the configuration
export function addCycle(cycle: Cycle) {
  return config.addComponent('cycles', cycle);
}

// Update an existing cycle
export function updateCycle(cycle: Cycle) {
  const index = getCycleIndex(cycle.id);
  if (index === -1) {
    logger.error(`Cycle with ID ${cycle.id} not found`);
    return false;
  }

  return config.updateComponent('cycles', index, cycle);
}

// Remove a cycle by ID
export function removeCycle(id: string) {
  const index = getCycleIndex(id);
  if (index === -1) {
    logger.error(`Invalid cycle ID: ${id}`);
    return false;
  }

  // Note: Currently only supports removing the last cycle
  // as per the config store implementation
  return config.removeLastComponent('cycles');
}

// Remove the last cycle from the configuration
export function removeLastCycle() {
  // Note: This implementation only removes the last cycle
  // as per the config store implementation
  return config.removeLastComponent('cycles');
}

// Export all cycle functions in one object
export const cycle = {
  getCycles,
  getCycle,
  getCycleIndex,
  createNewCycle,
  addCycle,
  updateCycle,
  removeCycle,
  removeLastCycle
};