/**
 * Units Configuration
 * 
 * This file contains all unit-related configuration parameters for position display
 * and input formatting throughout the application.
 */

// Precision constants for position values
export const LINEAR_PRECISION = 1; // mm - use Math.round for 1mm precision
export const ANGULAR_PRECISION = 0.1; // degrees - use toFixed(1) for 0.1° precision

// Display decimal places
export const LINEAR_DISPLAY_DECIMALS = 0; // No decimal places for linear (mm)
export const ANGULAR_DISPLAY_DECIMALS = 1; // One decimal place for angular (degrees)

// Unit labels
export const LINEAR_UNIT = 'mm';
export const ANGULAR_UNIT = '°';

/**
 * Get the step value for HTML input elements based on axis type
 * @param isLinear - Whether the axis is linear (true) or angular (false)
 * @returns Step value as string for input step attribute
 */
export function getInputStep(isLinear: boolean): string {
  return isLinear ? LINEAR_PRECISION.toString() : ANGULAR_PRECISION.toString();
}

/**
 * Get the unit label for an axis type
 * @param isLinear - Whether the axis is linear (true) or angular (false)
 * @returns Unit label string
 */
export function getUnitLabel(isLinear: boolean): string {
  return isLinear ? LINEAR_UNIT : ANGULAR_UNIT;
}

/**
 * Get the number of decimal places for display
 * @param isLinear - Whether the axis is linear (true) or angular (false)
 * @returns Number of decimal places
 */
export function getDisplayDecimals(isLinear: boolean): number {
  return isLinear ? LINEAR_DISPLAY_DECIMALS : ANGULAR_DISPLAY_DECIMALS;
}




