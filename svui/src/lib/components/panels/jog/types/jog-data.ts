import type { JogPanelState, StepSizeConfig, AxisConfig } from './jog-panel.types';
import { controllerStore } from '$lib/stores/controller/index.svelte';

// Separate step sizes for linear and angular axes
export const LINEAR_STEP_SIZES = {
  small: 1,    // 1mm precision for linear
  medium: 10,  // 10mm precision for linear
  large: 100   // 100mm precision for linear
};

export const ANGULAR_STEP_SIZES = {
  small: 0.1,  // 0.1° precision for angular
  medium: 1,   // 1° precision for angular  
  large: 10    // 10° precision for angular
};

// Initial state for jog panel
export const INITIAL_STATE: JogPanelState = {
  currentPosition: getInitialPositionData(),
  activeTab: 'axis',
  stepSize: 'medium',
  isMoving: false,
  lastError: null,
  axisSettings: getAxisSettings()
};

// Color list for axes - cycles through these colors by index
const AXIS_COLORS = [
  'cyan', 'magenta', 'yellow', 'purple', 'orange', 'emerald', 'rose', 'indigo', 'amber', 'teal'
];

// Generate AXIS_CONFIG from controller configuration
export function getAxisConfig(): AxisConfig[] {
  const axes = controllerStore.getAxes();
  return axes.map((axis, index) => ({
    key: `axis${index}`,
    label: axis.name || `Axis ${index}`,
    color: AXIS_COLORS[index % AXIS_COLORS.length],
    isLinear: axis.linear || false,
    // Copy all properties from controller Axis interface
    enco_offst: axis.enco_offst,
    enco_resol: axis.enco_resol,
    gear_ratio: axis.gear_ratio,
    slv_idx: axis.slv_idx,
    min_pos: axis.min_pos,
    max_pos: axis.max_pos,
    network_idx: axis.network_idx
  }));
}

// Validate if joint positions are available and valid
export function validateJointPositions(currentJointPositions: number[]): boolean[] {
  return currentJointPositions.map(pos => pos !== undefined && pos !== null);
}

// Generate axis settings from controller configuration
export function getAxisSettings(currentJointPositions?: number[]): JogPanelState['axisSettings'] {
  const axes = controllerStore.getAxes();
  const settings: Array<{ enabled: boolean; min: number; max: number }> = [];
  
  // Validate current positions if provided
  const positionValidation = currentJointPositions ? validateJointPositions(currentJointPositions) : [];
  
  axes.forEach((axis, index) => {
    // Check if axis has valid position configuration
    const hasValidConfig = axis.min_pos !== undefined || axis.max_pos !== undefined;
    // Check if current position is valid (default to true if not provided)
    const hasValidPosition = positionValidation[index] ?? true;
    
    settings.push({
      enabled: hasValidConfig && hasValidPosition,  // Disable if no limits OR no current position
      min: axis.min_pos ?? (axis.linear ? -999999 : -90),  // No limits for linear, ±90° for angular
      max: axis.max_pos ?? (axis.linear ? 999999 : 90)
    });
  });
  
  return settings;
}

// Generate initial position data structure from controller configuration
export function getInitialPositionData(): number[] {
  const axes = controllerStore.getAxes();
  return new Array(axes.length).fill(0); // Initialize all positions to 0
}

// Get step size for a specific axis type (linear vs angular)
export function getStepSizeForAxis(stepSize: 'small' | 'medium' | 'large', isLinear: boolean): number {
  const stepSizes = isLinear ? LINEAR_STEP_SIZES : ANGULAR_STEP_SIZES;
  return stepSizes[stepSize];
}

// Get display text for step sizes
export function getStepSizeDisplayText(stepSize: 'small' | 'medium' | 'large'): string {
  const linearSize = LINEAR_STEP_SIZES[stepSize];
  const angularSize = ANGULAR_STEP_SIZES[stepSize];
  return `${angularSize}°/${linearSize}mm`;
}

// Color classes for UI components
export const COLOR_CLASSES = {
  cyan: { bg: 'bg-cyan-50', border: 'border-cyan-200', text: 'text-cyan-700', button: 'hover:bg-cyan-100' },
  magenta: { bg: 'bg-fuchsia-50', border: 'border-fuchsia-200', text: 'text-fuchsia-700', button: 'hover:bg-fuchsia-100' },
  yellow: { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-700', button: 'hover:bg-yellow-100' },
  purple: { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700', button: 'hover:bg-purple-100' },
  orange: { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700', button: 'hover:bg-orange-100' },
  emerald: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', button: 'hover:bg-emerald-100' },
  rose: { bg: 'bg-rose-50', border: 'border-rose-200', text: 'text-rose-700', button: 'hover:bg-rose-100' },
  indigo: { bg: 'bg-indigo-50', border: 'border-indigo-200', text: 'text-indigo-700', button: 'hover:bg-indigo-100' },
  amber: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', button: 'hover:bg-amber-100' },
  teal: { bg: 'bg-teal-50', border: 'border-teal-200', text: 'text-teal-700', button: 'hover:bg-teal-100' }
};
