// Controller cycle store
import { config } from './config.svelte';
import type { Cycle } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';

// Define UI-specific interface with id field
export interface CycleConfig extends Cycle {
  id: string;
}

// Re-export types
export type { Cycle };

// Get all cycles from configuration
export function getCycles(): CycleConfig[] {
  const cycles = config.configuration()?.cycles || [];
  return cycles.map((cycle, idx) => ({
    ...cycle,
    id: `cycle-${idx}`,
  }));
}

// Get a specific cycle by ID
export function getCycle(id: string): CycleConfig | null {
  const cycles = getCycles();
  return cycles.find(cycle => cycle.id === id) || null;
}

// Get cycle index by ID
export function getCycleIndex(id: string): number {
  // Extract index from ID (format: cycle-{index})
  const match = id.match(/^cycle-(\d+)$/);
  if (!match) {
    logger.error(`Invalid cycle ID format: ${id}`);
    return -1;
  }

  return parseInt(match[1], 10);
}

// Add a new cycle to the configuration
export function addCycle(cycle: Omit<Cycle, 'id'>) {
  return config.addComponent('cycles', cycle);
}

// Update an existing cycle
export function updateCycle(cycle: CycleConfig) {
  const index = getCycleIndex(cycle.id);
  if (index === -1) {
    logger.error(`Cycle with ID ${cycle.id} not found`);
    return false;
  }

  // Remove the id field before sending to backend
  const { id, ...cycleData } = cycle;
  return config.updateComponent('cycles', index, cycleData);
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
  addCycle,
  updateCycle,
  removeCycle,
  removeLastCycle
};