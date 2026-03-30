// Controller camera store
import { config } from './config.svelte';
import type { Camera } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';
import { generateHashId, validateCameraId, isDuplicateId } from '$lib/utils/id-generator';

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

// Generate a new camera with default values and hash ID
export function createNewCamera(existingCount: number = 0): Camera {
  return {
    id: `Camera-${existingCount + 1}`,
    exposure_time: 0.01,
    pixel_size: 0.0055,
    focal_length: 16,
    pos: [0, 0, 0, 0, 0, 0],
    fixed_image_path: ''
  };
}

// Check if camera ID is duplicate
export function isCameraIdDuplicate(id: string, excludeIndex?: number): boolean {
  const cameras = getCameras();
  return cameras.some((c, idx) => c.id === id && idx !== excludeIndex);
}

// Add a new camera to the configuration
export function addCamera(camera: Camera) {
  // Validate camera ID format
  if (!validateCameraId(camera.id)) {
    logger.error(`Invalid camera ID format: ${camera.id}`);
    return false;
  }
  
  // Check if camera with this ID already exists
  const cameras = getCameras();
  if (isDuplicateId(camera.id, cameras)) {
    logger.error(`Camera with ID ${camera.id} already exists`);
    return false;
  }
  
  return config.addComponent('cameras', camera);
}

// Update an existing camera
export function updateCamera(camera: Camera, originalId?: string) {
  // Use originalId if provided (for when ID was changed), otherwise use current ID
  const idToFind = originalId || camera.id;
  const index = getCameraIndex(idToFind);
  
  if (index === -1) {
    logger.error(`Camera with ID ${idToFind} not found`);
    return false;
  }
  
  // If ID changed, validate the new ID
  if (originalId && originalId !== camera.id) {
    if (!validateCameraId(camera.id)) {
      logger.error(`Invalid camera ID format: ${camera.id}`);
      return false;
    }
    
    // Check if new ID conflicts with another camera (excluding current index)
    const cameras = getCameras();
    if (cameras.some((c, idx) => c.id === camera.id && idx !== index)) {
      logger.error(`Camera with ID ${camera.id} already exists`);
      return false;
    }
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
  createNewCamera,
  isCameraIdDuplicate,
  addCamera,
  updateCamera,
  removeLastCamera
};
