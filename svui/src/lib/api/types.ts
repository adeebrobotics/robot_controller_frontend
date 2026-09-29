/**
 * Re-export all types from the modular types directory
 * Central export barrel for common and domain API types.
 */

export * from './types/common';
export * from './types/axis';
export * from './types/group';
export * from './types/conveyor';
export * from './types/container';
export * from './types/coe';

/**
 * API Resource types (matching server types)
 */
export interface ResourceId {
  id: number;
}
