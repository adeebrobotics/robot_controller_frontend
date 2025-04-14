/**
 * Validation utilities for configuration forms
 */

import type { Ethernet, Ethercat, Axis, Group, Camera, Conveyor, Part } from '$lib/stores/controller';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

/**
 * Validate Ethernet configuration
 */
export function validateEthernetConfig(config: Ethernet): ValidationResult {
  const errors: Record<string, string> = {};
  
  // Add validation rules as needed
  // Example: if (condition) errors.fieldName = 'Error message';
  
  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Validate EtherCAT configuration
 */
export function validateEthercatConfig(config: Ethercat): ValidationResult {
  const errors: Record<string, string> = {};
  
  if (!config.esi_file_path) {
    errors.esi_file_path = 'ESI file path is required';
  }
  
  if (config.cycle_time <= 0) {
    errors.cycle_time = 'Cycle time must be positive';
  }
  
  if (config.shift_time < 0) {
    errors.shift_time = 'Shift time cannot be negative';
  }
  
  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Validate Axis configuration
 */
export function validateAxisConfig(axis: Axis): ValidationResult {
  const errors: Record<string, string> = {};
  
  if (axis.gear_ratio <= 0) {
    errors.gear_ratio = 'Gear ratio must be positive';
  }
  
  // Add more validation rules as needed
  
  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Validate Group configuration
 */
export function validateGroupConfig(group: Group): ValidationResult {
  const errors: Record<string, string> = {};
  
  if (!group.axs_idx_vec || group.axs_idx_vec.length === 0) {
    errors.axs_idx_vec = 'At least one axis must be selected';
  }
  
  if (!group.joint_pos_min_vec || group.joint_pos_min_vec.length === 0) {
    errors.joint_pos_min_vec = 'Joint position minimum values are required';
  }
  
  if (!group.joint_pos_max_vec || group.joint_pos_max_vec.length === 0) {
    errors.joint_pos_max_vec = 'Joint position maximum values are required';
  }
  
  if (group.joint_pos_min_vec && group.joint_pos_max_vec && 
      group.joint_pos_min_vec.length !== group.joint_pos_max_vec.length) {
    errors.joint_pos_vec = 'Joint position min and max arrays must have the same length';
  }
  
  if (!group.pos || group.pos.length !== 6) {
    errors.pos = 'Position must have 6 values';
  }
  
  if (!group.group_type) {
    errors.group_type = 'Group type is required';
  }
  
  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Validate Camera configuration
 */
export function validateCameraConfig(camera: Camera): ValidationResult {
  const errors: Record<string, string> = {};
  
  if (!camera.id) {
    errors.id = 'Camera ID is required';
  }
  
  if (camera.exposure_time <= 0) {
    errors.exposure_time = 'Exposure time must be positive';
  }
  
  if (camera.pixel_size <= 0) {
    errors.pixel_size = 'Pixel size must be positive';
  }
  
  if (camera.focal_length <= 0) {
    errors.focal_length = 'Focal length must be positive';
  }
  
  if (!camera.pos || camera.pos.length !== 6) {
    errors.pos = 'Position must have 6 values';
  }
  
  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Validate Conveyor configuration
 */
export function validateConveyorConfig(conveyor: Conveyor): ValidationResult {
  const errors: Record<string, string> = {};
  
  if (conveyor.width <= 0) {
    errors.width = 'Width must be positive';
  }
  
  if (conveyor.length <= 0) {
    errors.length = 'Length must be positive';
  }
  
  if (!conveyor.cam_idx_vec || conveyor.cam_idx_vec.length === 0) {
    errors.cam_idx_vec = 'At least one camera must be selected';
  }
  
  if (!conveyor.pos || conveyor.pos.length !== 6) {
    errors.pos = 'Position must have 6 values';
  }
  
  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Validate Part configuration
 */
export function validatePartConfig(part: Part): ValidationResult {
  const errors: Record<string, string> = {};
  
  if (part.width <= 0) {
    errors.width = 'Width must be positive';
  }
  
  if (part.length <= 0) {
    errors.length = 'Length must be positive';
  }
  
  if (part.height <= 0) {
    errors.height = 'Height must be positive';
  }
  
  if (part.mass <= 0) {
    errors.mass = 'Mass must be positive';
  }
  
  if (!part.label) {
    errors.label = 'Label is required';
  }
  
  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}
