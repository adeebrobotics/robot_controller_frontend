// Controller group store
import { config } from './config.svelte';
import type { Group } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';

// Define group interface with id and name fields
export interface GroupConfig extends Group {
  id: number;
  name: string;
}

// Re-export types
export type { Group };

// Get all groups from configuration
export function getGroups() {
  const groups = config.configuration()?.groups || [];
  return groups.map((group, idx) => ({
    name: `Group ${idx}`,
    ...group,
    id: idx,
  }));
}

// Get a specific group by index
export function getGroup(index: number) {
  const groups = getGroups();
  const group = (index >= 0 && index < groups.length) ? groups[index] : null;
  return group;
}

// Add a new group to the configuration
export function addGroup(group: Group) {
  return config.addComponent('groups', group);
}

// Update an existing group
export function updateGroup(index: number, group: Group) {
  if (index < 0) {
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
