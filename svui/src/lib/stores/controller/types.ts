// Controller store types
import type { Controller } from '$lib/types/controller.types';
import { CfgType } from '$lib/types/controller.types';
import type { RobotModelType } from '$lib/services/robot_loader';

// Re-export controller types for convenience
// TODO: huh.. are we hiding some bad implementation here?
export { CfgType };
export type { Controller };
export type { RobotModelType };

// Error details interface
export interface ErrorDetails {
  type: 'validation' | 'network' | 'parse' | 'unknown';
  field?: string;
  expected?: string;
  message: string;
}
