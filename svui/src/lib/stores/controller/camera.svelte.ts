// Controller camera store
import { config } from './config.svelte';
import type { Camera } from '$lib/types/controller.types';
import { logger } from '$lib/utils/logger';
import { validateCameraId, isDuplicateId } from '$lib/utils/id-generator';

import { nanoid } from 'nanoid';

// Define camera interface with _uid
export interface CameraConfig extends Camera {
  _uid?: string;
}

// Re-export types
export type { Camera };

// Get all cameras from configuration
export function getCameras(): CameraConfig[] {
  const configuration = config.configuration();
  return (configuration?.cameras || []) as CameraConfig[];
}

// Get a specific camera by _uid, ID, or index
export function getCamera(identifier: string | number): CameraConfig | null {
  const cameras = getCameras();
  if (typeof identifier === 'number') {
    return (identifier >= 0 && identifier < cameras.length) ? cameras[identifier] : null;
  }
  return cameras.find(camera => camera._uid === identifier || camera.id === identifier) || null;
}

// Get camera index by _uid or ID
export function getCameraIndex(idOrUid: string): number {
  const cameras = getCameras();
  return cameras.findIndex(camera => camera._uid === idOrUid || camera.id === idOrUid);
}

// Generate a new camera with default values, sequential ID, and unique _uid
export function createNewCamera(idxOrCount?: number, cameraData?: Partial<CameraConfig>): CameraConfig {
  const count = idxOrCount !== undefined ? idxOrCount : getCameras().length;
  return {
    _uid: nanoid(8),
    id: `Camera-${count}`,
    exposure_time: 0.01,
    pixel_size: 0.0055,
    focal_length: 16,
    pos: [0, 0, 0, 0, 0, 0],
    fixed_image_path: '',
    ...cameraData
  };
}

// Check if camera ID is duplicate
export function isCameraIdDuplicate(id: string, excludeIndex?: number): boolean {
  const cameras = getCameras();
  return cameras.some((c, idx) => c.id === id && idx !== excludeIndex);
}

// Add a new camera to the configuration (appends to end of array)
export function addCamera(camera: CameraConfig) {
  const newCamera = {
    ...camera,
    _uid: camera._uid || nanoid(8)
  };
  
  // Validate camera ID format
  if (!validateCameraId(newCamera.id)) {
    const error = `Invalid camera ID format: ${newCamera.id}`;
    logger.error(error);
    return { success: false, error };
  }
  
  // Check if camera with this ID already exists
  const cameras = getCameras();
  if (isDuplicateId(newCamera.id, cameras)) {
    const error = `Camera with ID ${newCamera.id} already exists`;
    logger.error(error);
    return { success: false, error };
  }
  
  const result = config.addComponent('cameras', newCamera);
  if (!result.success) {
    logger.error('Failed to add new camera:', result.error);
  }
  return result;
}

// Update an existing camera by _uid, originalId, or index
export function updateCamera(camera: CameraConfig, originalId?: string, targetIndex?: number) {
  const cameras = getCameras();
  let index = targetIndex !== undefined ? targetIndex : -1;
  
  if (index < 0 || index >= cameras.length) {
    if (camera._uid) {
      index = cameras.findIndex(c => c._uid === camera._uid);
    }
  }

  if (index < 0 || index >= cameras.length) {
    const idToFind = originalId || camera.id;
    index = getCameraIndex(idToFind);
  }
  
  if (index === -1) {
    const error = `Camera not found`;
    logger.error(error);
    return { success: false, error };
  }
  
  // If ID changed, validate the new ID
  if ((originalId && originalId !== camera.id) || (cameras[index] && cameras[index].id !== camera.id)) {
    if (!validateCameraId(camera.id)) {
      const error = `Invalid camera ID format: ${camera.id}`;
      logger.error(error);
      return { success: false, error };
    }
    
    // Check if new ID conflicts with another camera (excluding current index)
    if (cameras.some((c, idx) => c.id === camera.id && idx !== index)) {
      const error = `Camera with ID ${camera.id} already exists`;
      logger.error(error);
      return { success: false, error };
    }
  }
  
  const result = config.updateComponent('cameras', index, camera);
  if (!result.success) {
    logger.error(`Failed to update camera at index ${index}:`, result.error);
  }
  return result;
}

// Check if a camera can be safely removed
export function canRemoveCamera(index?: number) {
  return config.canRemoveComponent('cameras', index);
}

// Remove a camera (defaults to last element matching backend policy)
export function removeCamera(index?: number) {
  const result = config.removeComponent('cameras', index);
  if (!result.success) {
    logger.error('Failed to remove camera:', result.error);
  }
  return result;
}

// Remove the last camera from the configuration
export function removeLastCamera() {
  return removeCamera();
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
  canRemoveCamera,
  removeCamera,
  removeLastCamera
};
