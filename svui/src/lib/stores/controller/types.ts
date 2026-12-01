// Config store types
import type { Config } from '$lib/types/config.types';
import { CfgType } from '$lib/types/config.types';
import type { RobotModelType } from '$lib/config/model_registry';

// Re-export config types for convenience
// TODO: huh.. are we hiding some bad implementation here?
export { CfgType };
export type { Config };
export type { RobotModelType };

// Error details interface
export interface ErrorDetails {
  type: 'validation' | 'network' | 'parse' | 'unknown';
  field?: string;
  expected?: string;
  message: string;
}
