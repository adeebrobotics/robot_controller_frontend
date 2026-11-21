import { uiConfig } from '$lib/stores/system/ui-config.svelte';

/**
 * Units Configuration
 * 
 * This file contains all unit-related configuration parameters for position display
 * and input formatting throughout the application, sourced from static UI config.
 */

// Precision constants for position values (proxied for dynamic config updates)
export const LINEAR_PRECISION = 1;
export const ANGULAR_PRECISION = 0.1;

// Display decimal places
export const LINEAR_DISPLAY_DECIMALS = 0;
export const ANGULAR_DISPLAY_DECIMALS = 1;

// Unit labels
export const LINEAR_UNIT = 'mm';
export const ANGULAR_UNIT = '°';

/**
 * Get the step value for HTML input elements based on axis type
 * @param isLinear - Whether the axis is linear (true) or angular (false)
 * @returns Step value as string for input step attribute
 */
export function getInputStep(isLinear: boolean): string {
  return isLinear
    ? uiConfig.units.linear.precision.toString()
    : uiConfig.units.angular.precision.toString();
}

/**
 * Get the unit label for an axis type
 * @param isLinear - Whether the axis is linear (true) or angular (false)
 * @returns Unit label string
 */
export function getUnitLabel(isLinear: boolean): string {
  return isLinear ? uiConfig.units.linear.unit : uiConfig.units.angular.unit;
}

/**
 * Get the number of decimal places for display
 * @param isLinear - Whether the axis is linear (true) or angular (false)
 * @returns Number of decimal places
 */
export function getDisplayDecimals(isLinear: boolean): number {
  return isLinear ? uiConfig.units.linear.decimals : uiConfig.units.angular.decimals;
}
