// Controller camera store
import { config } from './config.svelte';
import type { Camera } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';

// Re-export types
export type { Camera };

// Get all cameras from configuration
export function getCameras() {
  const configuration = config.configuration();
  return configuration?.cameras || [];
}

// Get a specific camera by ID
export function getCamera(id: string) {
  const cameras = getCameras();
  return cameras.find(camera => camera.id === id) || null;
}

// Get camera index by ID
export function getCameraIndex(id: string): number {
  const cameras = getCameras();
  return cameras.findIndex(camera => camera.id === id);
}

// Add a new camera to the configuration
export function addCamera(camera: Camera) {
  // Check if camera with this ID already exists
  const cameras = getCameras();
  if (cameras.some(c => c.id === camera.id)) {
    logger.error(`Camera with ID ${camera.id} already exists`);
    return false;
  }
  
  return config.addComponent('cameras', camera);
}

// Update an existing camera
export function updateCamera(camera: Camera) {
  const index = getCameraIndex(camera.id);
  if (index === -1) {
    logger.error(`Camera with ID ${camera.id} not found`);
    return false;
  }
  
  return config.updateComponent('cameras', index, camera);
}

// Remove a camera from the configuration
export function removeLastCamera() {
  // Note: This implementation only removes the last camera
  // as per the config store implementation
  return config.removeLastComponent('cameras');
}

// Export the camera store functions as a single object for compatibility
export const camera = {
  getCameras,
  getCamera,
  getCameraIndex,
  addCamera,
  updateCamera,
  removeLastCamera
};
