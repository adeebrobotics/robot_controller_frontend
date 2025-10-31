// Controller container store
import { config } from './config.svelte';
import type { Container } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';

// Define UI-specific interface with id field
export interface ContainerConfig extends Container {
  id: string;
}

// Re-export types
export type { Container };

// Get all containers from configuration
export function getContainers(): ContainerConfig[] {
  const containers = config.configuration()?.containers || [];
  return containers.map((container, idx) => ({
    ...container,
    id: `container-${idx}`,
  }));
}

// Get a specific container by ID
export function getContainer(id: string): ContainerConfig | null {
  const containers = getContainers();
  return containers.find(container => container.id === id) || null;
}

// Get container index by ID
export function getContainerIndex(id: string): number {
  // Extract index from ID (format: container-{index})
  const match = id.match(/^container-(\d+)$/);
  if (!match) {
    logger.error(`Invalid container ID format: ${id}`);
    return -1;
  }

  return parseInt(match[1], 10);
}

// Add a new container to the configuration
export function addContainer(container: Omit<Container, 'id'>) {
  return config.addComponent('containers', container);
}

// Update an existing container
export function updateContainer(container: ContainerConfig) {
  const index = getContainerIndex(container.id);
  if (index === -1) {
    logger.error(`Container with ID ${container.id} not found`);
    return false;
  }

  // Remove the id field before updating the backend
  const { id, ...containerData } = container;
  return config.updateComponent('containers', index, containerData);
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
  addContainer,
  updateContainer,
  removeContainer,
  removeLastContainer
};
