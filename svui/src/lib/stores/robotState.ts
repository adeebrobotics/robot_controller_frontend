import { writable, derived, get } from 'svelte/store';
import { logger } from '$lib/utils/logger';

// Re-export the unified robot model interfaces
export type { RobotModel, RobotState } from '$lib/robo_models/interfaces/robot_model';
export type { RobotPosition, ARC1000Position } from '$lib/robo_models/interfaces/robot_position';

/**
 * ARC1000-specific position parameters
 * @deprecated Use ARC1000Position interface instead
 */
export interface IARC1000Pos {
  Rz: number; // Rotation around Z-axis specific to ARC1000
}
