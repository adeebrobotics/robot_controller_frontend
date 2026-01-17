// Controller container store
import { config } from './config.svelte';
import type { Container } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';
import { nanoid } from 'nanoid';

// Re-export types
export type { Container };

// Get all containers from configuration
export function getContainers(): Container[] {
  const containers = config.configuration()?.containers || [];
  return containers;
}

// Get a specific container by ID
export function getContainer(id: string): Container | null {
  const containers = getContainers();
  return containers.find(container => container.id === id) || null;
}

// Get container index by ID
export function getContainerIndex(id: string): number {
  const containers = getContainers();
  return containers.findIndex(container => container.id === id);
}

// Generate a new container with default values
export function createNewContainer(): Container {
  return {
    id: nanoid(6),
    width: 100,
    length: 100,
    height: 50,
    width_space: 10,
    length_space: 10,
    cam_idx_vec: [],
    pos: [0, 0, 0, 0, 0, 0],
    descend_dist: 10
  };
}

// Add a new container to the configuration
export function addContainer(container: Container) {
  return config.addComponent('containers', container);
}

// Update an existing container
export function updateContainer(container: Container) {
  const index = getContainerIndex(container.id);
  if (index === -1) {
    logger.error(`Container with ID ${container.id} not found`);
    return false;
  }

  return config.updateComponent('containers', index, container);
}

// Remove a container by ID
export function removeContainer(id: string) {
  const index = getContainerIndex(id);
  if (index === -1) {
    logger.error(`Invalid container ID: ${id}`);
    return false;
  }

  // Note: Currently only supports removing the last container
  // as per the config store implementation
  return config.removeLastComponent('containers');
}

// Remove the last container from the configuration
export function removeLastContainer() {
  // Note: This implementation only removes the last container
  // as per the config store implementation
  return config.removeLastComponent('containers');
}

// Export the container store functions as a single object for compatibility
export const container = {
  getContainers,
  getContainer,
  getContainerIndex,
  createNewContainer,
  addContainer,
  updateContainer,
  removeContainer,
  removeLastContainer
};
