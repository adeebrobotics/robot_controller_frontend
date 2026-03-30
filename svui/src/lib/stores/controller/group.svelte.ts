// Controller group store
import { config } from './config.svelte';
import type { Group } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';

// Define group interface with id and name fields
export interface GroupConfig extends Group {
  idx: number;
  name: string;
}

// Re-export types
export type { Group };

// Get all groups from configuration (IDs already injected by config store)
export function getGroups(): GroupConfig[] {
  const groups = config.configuration()?.groups || [];
  return groups as GroupConfig[];
}

// Get a specific group by index
export function getGroup(index: number): GroupConfig | null {
  const groups = getGroups();
  return (index >= 0 && index < groups.length) ? groups[index] : null;
}

// Create a new group with ID (used when adding new groups)
export function createNewGroup(groupData: Omit<GroupConfig, 'idx' | 'name'>): GroupConfig {
  const groups = getGroups();
  const newIdx = groups.length; // New ID is the next array index
  
  return {
    idx: newIdx,
    name: `Group ${newIdx}`,
    ...groupData
  };
}

// Add a new group to the configuration
export function addGroup(group: Omit<GroupConfig, 'idx' | 'name'>) {
  const newGroup = createNewGroup(group);
  return config.addComponent('groups', newGroup);
}

// Update an existing group by ID
export function updateGroup(group: GroupConfig) {
  const index = group.idx;
  const groups = getGroups();
  
  if (index === undefined || index < 0 || index >= groups.length) {
    logger.error(`Invalid group index: ${index}`);
    return false;
  }
  
  return config.updateComponent('groups', index, group);
}

// Remove the last group from the configuration
export function removeLastGroup() {
  // Note: This implementation only removes the last group
  // as per the config store implementation
  return config.removeLastComponent('groups');
}

// Export the group store functions as a single object for compatibility
export const group = {
  getGroups,
  getGroup,
  addGroup,
  updateGroup,
  removeLastGroup
};
