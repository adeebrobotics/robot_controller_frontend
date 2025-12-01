/**
 * Position Formatting Utility
 * 
 * Provides unified formatting functions for position values throughout the application.
 * Uses constants from units-config.ts to ensure consistent precision.
 */

import { LINEAR_DISPLAY_DECIMALS, ANGULAR_DISPLAY_DECIMALS } from '$lib/config/units-config';

/**
 * Format a position value for display with appropriate precision
 * @param value - The numeric value to format
 * @param isLinear - Whether this is a linear (true) or angular (false) value
 * @returns Formatted string with appropriate decimal places
 */
export function formatPositionValue(value: number, isLinear: boolean): string {
  const safeValue = value ?? 0;
  
  if (isLinear) {
    // Linear values: round to nearest integer (1mm precision)
    return Math.round(safeValue).toString();
  } else {
    // Angular values: format to 1 decimal place (0.1° precision)
    return safeValue.toFixed(ANGULAR_DISPLAY_DECIMALS);
  }
}

/**
 * Round a position value to the appropriate precision for submission
 * @param value - The numeric value to round
 * @param isLinear - Whether this is a linear (true) or angular (false) value
 * @returns Rounded numeric value
 */
export function roundPositionValue(value: number, isLinear: boolean): number {
  const safeValue = value ?? 0;
  
  if (isLinear) {
    // Linear values: round to nearest integer (1mm precision)
    return Math.round(safeValue);
  } else {
    // Angular values: round to 1 decimal place (0.1° precision)
    return Math.round(safeValue * 10) / 10;
  }
}

/**
 * Format an array of position values based on their axis types
 * @param values - Array of position values
 * @param axisTypes - Array of booleans indicating if each axis is linear
 * @returns Array of formatted strings
 */
export function formatPositionArray(values: number[], axisTypes: boolean[]): string[] {
  return values.map((value, index) => 
    formatPositionValue(value, axisTypes[index] ?? false)
  );
}

/**
 * Round an array of position values based on their axis types
 * @param values - Array of position values
 * @param axisTypes - Array of booleans indicating if each axis is linear
 * @returns Array of rounded numeric values
 */
export function roundPositionArray(values: number[], axisTypes: boolean[]): number[] {
  return values.map((value, index) => 
    roundPositionValue(value, axisTypes[index] ?? false)
  );
}




