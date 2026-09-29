// Controller container store
import { config } from './config.svelte';
import type { Container } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';

import { nanoid } from 'nanoid';

// Define container interface with _uid
export interface ContainerConfig extends Container {
  _uid?: string;
}

// Re-export types
export type { Container };

// Get all containers from configuration
export function getContainers(): ContainerConfig[] {
  const containers = config.configuration()?.containers || [];
  return containers as ContainerConfig[];
}

// Get a specific container by index or _uid
export function getContainer(identifier: number | string): ContainerConfig | null {
  const containers = getContainers();
  if (typeof identifier === 'number') {
    return (identifier >= 0 && identifier < containers.length) ? containers[identifier] : null;
  }
  return containers.find(c => c._uid === identifier) || null;
}

// Get container index by index or _uid
export function getContainerIndex(identifier: number | string): number {
  if (typeof identifier === 'number') return identifier;
  const containers = getContainers();
  return containers.findIndex(c => c._uid === identifier);
}

// Generate a new container with default values and unique _uid
export function createNewContainer(data?: Partial<ContainerConfig>): ContainerConfig {
  return {
    _uid: nanoid(8),
    width: 80.0,
    length: 325.0,
    height: 3.0,
    width_space: 0.0,
    length_space: 15.0,
    cam_idx_vec: [],
    pos: [0, 0, 0, 0, 0, 0],
    descend_dist: 10,
    ...data
  };
}

// Add a new container to the configuration (appends to end of array)
export function addContainer(containerData?: Partial<ContainerConfig>) {
  const newContainer = createNewContainer(containerData);
  const result = config.addComponent('containers', newContainer);
  if (!result.success) {
    logger.error('Failed to add container:', result.error);
  }
  return result;
}

// Update an existing container by index or _uid
export function updateContainer(containerData: ContainerConfig, targetIndex?: number) {
  const containers = getContainers();
  let index = targetIndex;
  if (index === undefined && containerData._uid) {
    index = containers.findIndex(c => c._uid === containerData._uid);
  }
  if (index === undefined || index < 0 || index >= containers.length) {
    logger.error(`Invalid container index: ${index}`);
    return { success: false, error: `Invalid container index: ${index}` };
  }

  const result = config.updateComponent('containers', index, containerData);
  if (!result.success) {
    logger.error(`Failed to update container at index ${index}:`, result.error);
  }
  return result;
}

// Check if a container can be safely removed
export function canRemoveContainer(index?: number) {
  return config.canRemoveComponent('containers', index);
}

// Remove a container (defaults to last element matching backend policy)
export function removeContainer(index?: number) {
  const result = config.removeComponent('containers', index);
  if (!result.success) {
    logger.error('Failed to remove container:', result.error);
  }
  return result;
}

// Remove the last container from the configuration
export function removeLastContainer() {
  return removeContainer();
}

// Export the container store functions as a single object for compatibility
export const container = {
  getContainers,
  getContainer,
  getContainerIndex,
  createNewContainer,
  addContainer,
  updateContainer,
  canRemoveContainer,
  removeContainer,
  removeLastContainer
};
