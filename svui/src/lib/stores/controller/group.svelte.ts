// Controller group store
import { config } from './config.svelte';
import type { Group } from '$lib/types/config.types';
import { logger } from '$lib/utils/logger';

import { nanoid } from 'nanoid';

// Define group interface with _uid
export interface GroupConfig extends Group {
  _uid?: string;
  name?: string;
}

// Re-export types
export type { Group };

// Get all groups from configuration
export function getGroups(): GroupConfig[] {
  const groups = config.configuration()?.groups || [];
  return groups as GroupConfig[];
}

// Get a specific group by index or _uid
export function getGroup(identifier: number | string): GroupConfig | null {
  const groups = getGroups();
  if (typeof identifier === 'number') {
    return (identifier >= 0 && identifier < groups.length) ? groups[identifier] : null;
  }
  return groups.find(g => g._uid === identifier) || null;
}

// Helper to format group name from index
export function getGroupName(index: number): string {
  return `Group ${index}`;
}

// Create a new group with default values and unique _uid
export function createNewGroup(groupData?: Partial<GroupConfig>): GroupConfig {
  return {
    _uid: nanoid(8),
    axs_idx_vec: [],
    pos: [0, 0, 0, 0, 0, 0],
    world_type: 'XYZ',
    group_type: {
      Delta: {
        base_radius: 200,
        base_offset: 50,
        upper_arm_length: 250,
        lower_arm_length: 500,
        platform_offset: 50,
        platform_radius: 60,
        motor_angles: [0, 120, 240],
        upper_arm_mass: 1,
        lower_arm_mass: 0.5,
        lower_plate_mass: 0.5,
        upper_arm_cm_radius: 100,
        upper_arm_cm_inertia: 1000
      }
    },
    ...groupData,
    blending: groupData?.blending ?? 'none'
  };
}

// Add a new group to the configuration (appends to end of array)
export function addGroup(groupData?: Partial<GroupConfig>) {
  const newGroup = createNewGroup(groupData);
  const result = config.addComponent('groups', newGroup);
  if (!result.success) {
    logger.error('Failed to add new group:', result.error);
  }
  return result;
}

// Update an existing group by index or _uid
export function updateGroup(groupData: GroupConfig, targetIndex?: number) {
  const groups = getGroups();
  let index = targetIndex;
  if (index === undefined && groupData._uid) {
    index = groups.findIndex(g => g._uid === groupData._uid);
  }
  
  if (index === undefined || index < 0 || index >= groups.length) {
    logger.error(`Invalid group index: ${index}`);
    return { success: false, error: `Invalid group index: ${index}` };
  }
  
  const result = config.updateComponent('groups', index, groupData);
  if (!result.success) {
    logger.error(`Failed to update group at index ${index}:`, result.error);
  }
  return result;
}

// Check if a group can be safely removed
export function canRemoveGroup(index?: number) {
  return config.canRemoveComponent('groups', index);
}

// Remove a group (defaults to last element matching backend policy)
export function removeGroup(index?: number) {
  const result = config.removeComponent('groups', index);
  if (!result.success) {
    logger.error('Failed to remove group:', result.error);
  }
  return result;
}

// Remove the last group from the configuration
export function removeLastGroup() {
  return removeGroup();
}

// Export the group store functions as a single object for compatibility
export const group = {
  getGroups,
  getGroup,
  createNewGroup,
  addGroup,
  updateGroup,
  canRemoveGroup,
  removeGroup,
  removeLastGroup
};
